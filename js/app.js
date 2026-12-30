/**
 * 한국가스안전공사 수소신산업안전부 내부 전용 통합포털 — Core App Engine
 * 기능:
 *  1) 내부 직원 인증 게이트 (부서 접속코드 + 직원 성명/직급)
 *  2) 규제특례(산업통상부) + 규제자유특구(중소벤처기업부) 통합 조회 및 특구 CRUD 관리
 *  3) KGS 본사(음성 맹동) · 수소안전기술원(완주 봉동) 고정 날씨 + 전국 상세 시·군·구 날씨
 *  4) 부서 직원 간 일정 등록·공유 캘린더 (실시간 서버/클라우드 동기화 + 카톡/문자 공유 + .ics)
 *  5) 특례·특구 상세정보 내부 메모 스레드 (작성·수정·삭제·핀고정·태그·메모 필터)
 */

// ============================================================================
// 전역 상태
// ============================================================================
const STORAGE_KEYS = {
  SESSION: 'H2_INTERNAL_SESSION_V1',
  ZONES: 'H2_INTERNAL_RFZ_ZONES_V1',
  EVENTS: 'H2_INTERNAL_CAL_EVENTS_V1',
  MEMOS: 'H2_INTERNAL_CASE_MEMOS_V1',
  WEATHER_SEL: 'H2_INTERNAL_WEATHER_SEL_V1',
  WEATHER_FAVS: 'H2_INTERNAL_WEATHER_FAVS_V1',
  CLOUD_URL: 'H2_INTERNAL_CLOUD_SYNC_URL_V1'
};

const DEFAULT_STATIC_ACCESS_CODE = window.INTERNAL_ACCESS_CODE || 'kgs2026';

let syncMode = 'local'; // 'server' | 'cloud' | 'local'
let currentUser = null; // { name, role, token }
let activeTab = 'home';

let sandboxCases = [];
let rfzZones = [];
let calEvents = [];
let caseMemos = {}; // { [memoKey]: MemoItem[] }

// 규제특례 필터 상태
let sandboxState = {
  search: '',
  status: 'all',
  tag: 'all',
  memoOnly: false,
  view: 'cards'
};

// 규제특구 필터 상태
let rfzState = {
  search: '',
  status: 'all',
  region: 'all',
  memoOnly: false
};

// 캘린더 상태
let calViewYear = new Date().getFullYear();
let calViewMonth = new Date().getMonth(); // 0-indexed
let selectedCalDate = toYmd(new Date());
let calCategoryFilter = 'all';

// 현재 열린 모달 아이템
let activeSandboxCase = null;
let activeRfzZone = null;
let activeEventItem = null;

// 날씨 상태
let selectedWeatherRegion = window.findWeatherRegionById('kgs_hq');
let weatherFavorites = ['kgs_hq', 'kgs_h2tech', 'gn_gimhae', 'gn_changwon', 'us_nam', 'gw_donghae'];
let weatherCacheMemory = {};

const EVENT_CATEGORIES = {
  field: { label: '현장점검·출장', badgeClass: 'b-active', dotClass: 'evt-cat-field', cardClass: 'cat-field' },
  safety: { label: '안전위원회', badgeClass: 'b-law', dotClass: 'evt-cat-safety', cardClass: 'cat-safety' },
  review: { label: '특례·특구 심의', badgeClass: 'b-mss', dotClass: 'evt-cat-review', cardClass: 'cat-review' },
  meeting: { label: '부서회의', badgeClass: 'b-motir', dotClass: 'evt-cat-meeting', cardClass: 'cat-meeting' },
  leave: { label: '휴가·교육', badgeClass: 'b-temp', dotClass: 'evt-cat-leave', cardClass: 'cat-leave' },
  etc: { label: '기타', badgeClass: 'b-ended', dotClass: 'evt-cat-etc', cardClass: 'cat-etc' }
};

// ============================================================================
// 초기화
// ============================================================================
document.addEventListener('DOMContentLoaded', async () => {
  if (window.innerWidth >= 960) {
    sandboxState.view = 'table';
    updateSandboxViewButtons();
  }

  await detectSyncBackend();
  loadWeatherPrefs();
  initWeatherSelectors();

  const restored = await tryRestoreSession();
  if (restored) {
    unlockAppAndBoot();
  }
});

async function detectSyncBackend() {
  if (window.location.protocol.startsWith('http')) {
    try {
      const res = await fetch('/api/health?_t=' + Date.now(), { cache: 'no-store' });
      if (res.ok) {
        const info = await res.json();
        if (info && info.service === 'h2-internal-portal') {
          syncMode = 'server';
          const hintEl = document.getElementById('authDefaultHint');
          if (hintEl && info.hasCustomCode) {
            hintEl.textContent = '사내 서버 연동됨 — 부서 관리자가 설정한 접속코드를 입력하세요.';
          }
          return;
        }
      }
    } catch (e) {}
  }

  const savedCloudUrl = (localStorage.getItem(STORAGE_KEYS.CLOUD_URL) || '').trim();
  if (savedCloudUrl) {
    syncMode = 'cloud';
  } else {
    syncMode = 'local';
  }
}

// ============================================================================
// 1. 내부 인원 인증 게이트
// ============================================================================
async function tryRestoreSession() {
  let raw = localStorage.getItem(STORAGE_KEYS.SESSION) || sessionStorage.getItem(STORAGE_KEYS.SESSION);
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.name) return false;
    if (syncMode === 'server') {
      if (!parsed.token) return false;
      const res = await fetch('/api/auth/verify', {
        headers: { 'X-Internal-Token': parsed.token }
      });
      if (!res.ok) {
        localStorage.removeItem(STORAGE_KEYS.SESSION);
        sessionStorage.removeItem(STORAGE_KEYS.SESSION);
        return false;
      }
    }
    currentUser = parsed;
    return true;
  } catch (e) {
    return false;
  }
}

async function handleInternalLogin(e) {
  e.preventDefault();
  const name = (document.getElementById('authName').value || '').trim();
  const role = (document.getElementById('authRole').value || '').trim();
  const code = (document.getElementById('authCode').value || '').trim();
  const remember = document.getElementById('authRemember').checked;
  const errEl = document.getElementById('authError');
  errEl.classList.remove('show');

  if (!name || !code) {
    errEl.textContent = '직원 성명과 부서 접속코드를 모두 입력해 주세요.';
    errEl.classList.add('show');
    return;
  }

  if (syncMode === 'server') {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, role, accessCode: code })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        errEl.textContent = data.message || '접속코드가 일치하지 않습니다.';
        errEl.classList.add('show');
        return;
      }
      currentUser = { name, role: role || '수소신산업안전부', token: data.token };
    } catch (err) {
      errEl.textContent = '서버 연결에 실패했습니다. 잠시 후 다시 시도해 주세요.';
      errEl.classList.add('show');
      return;
    }
  } else {
    if (code !== DEFAULT_STATIC_ACCESS_CODE) {
      errEl.textContent = '부서 접속코드가 일치하지 않습니다.';
      errEl.classList.add('show');
      return;
    }
    currentUser = { name, role: role || '수소신산업안전부', token: 'static-local' };
  }

  const store = remember ? localStorage : sessionStorage;
  store.setItem(STORAGE_KEYS.SESSION, JSON.stringify(currentUser));
  unlockAppAndBoot();
}

function handleLogout() {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
  sessionStorage.removeItem(STORAGE_KEYS.SESSION);
  currentUser = null;
  closeModal('settingsModal');
  document.getElementById('appShell').classList.add('locked');
  document.getElementById('authGate').classList.remove('hidden');
  document.getElementById('authCode').value = '';
  showToast('안전하게 잠금(로그아웃) 처리되었습니다.');
}

async function unlockAppAndBoot() {
  document.getElementById('authGate').classList.add('hidden');
  document.getElementById('appShell').classList.remove('locked');
  renderUserAndSyncBadges();
  await loadAllData();
  refreshAllWeather(false);
}

function renderUserAndSyncBadges() {
  if (!currentUser) return;
  const roleStr = currentUser.role ? ` (${currentUser.role})` : '';
  document.getElementById('homeGreeting').textContent = `${currentUser.name}님, 안녕하세요`;
  const now = new Date();
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  document.getElementById('homeDateText').textContent =
    `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 (${days[now.getDay()]}) · 한국가스안전공사 수소신산업안전부`;

  const modeBadge = document.getElementById('homeSyncModeBadge');
  const syncDot = document.getElementById('syncDot');
  if (syncMode === 'server') {
    modeBadge.textContent = '🟢 부서 서버 실시간 공유';
    syncDot.classList.remove('local');
  } else if (syncMode === 'cloud') {
    modeBadge.textContent = '☁️ 클라우드 실시간 공유';
    syncDot.classList.remove('local');
  } else {
    modeBadge.textContent = '📱 기기 저장 (백업 공유)';
    syncDot.classList.add('local');
  }

  const userInfoEl = document.getElementById('settingsUserInfo');
  if (userInfoEl) {
    userInfoEl.innerHTML = `<b>${escapeHtml(currentUser.name)}</b>${escapeHtml(roleStr)} — 수소신산업안전부 내부 인증 완료`;
  }
}

// ============================================================================
// 2. 데이터 로드 및 실시간 동기화 계층 (서버 / 클라우드 / 로컬)
// ============================================================================
function authHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (currentUser && currentUser.token) {
    headers['X-Internal-Token'] = currentUser.token;
  }
  return headers;
}

async function loadAllData() {
  await loadSandboxCases();
  await refreshSharedData(false);
}

async function loadSandboxCases() {
  const ts = Date.now();
  if (syncMode === 'server') {
    try {
      const res = await fetch(`/api/cases?_t=${ts}`, { headers: authHeaders(), cache: 'no-store' });
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list) && list.length > 0) {
          sandboxCases = list;
          return;
        }
      }
    } catch (e) {}
  }

  if (window.location.protocol.startsWith('http')) {
    try {
      const res = await fetch(`./data/sandbox_cases.json?_t=${ts}`, { cache: 'no-store' });
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list) && list.length > 0) {
          sandboxCases = list;
          return;
        }
      }
    } catch (e) {}
  }

  if (Array.isArray(window.INTERNAL_SANDBOX_CASES)) {
    sandboxCases = window.INTERNAL_SANDBOX_CASES;
  }
}

async function refreshSharedData(showFeedback = false) {
  const ts = Date.now();

  if (syncMode === 'server') {
    try {
      const [zRes, eRes, mRes] = await Promise.all([
        fetch(`/api/zones?_t=${ts}`, { headers: authHeaders(), cache: 'no-store' }),
        fetch(`/api/events?_t=${ts}`, { headers: authHeaders(), cache: 'no-store' }),
        fetch(`/api/memos?_t=${ts}`, { headers: authHeaders(), cache: 'no-store' })
      ]);
      if (zRes.ok) rfzZones = await zRes.json();
      if (eRes.ok) calEvents = await eRes.json();
      if (mRes.ok) caseMemos = await mRes.json();
      cacheSharedToLocal();
      renderAllViews();
      if (showFeedback) showToast('부서 공유 서버와 최신 데이터 동기화를 완료했습니다.');
      return;
    } catch (e) {
      if (showFeedback) showToast('서버 동기화 지연 — 마지막 저장 데이터를 표시합니다.');
    }
  }

  if (syncMode === 'cloud') {
    const baseUrl = (localStorage.getItem(STORAGE_KEYS.CLOUD_URL) || '').replace(/\/+$/, '');
    if (baseUrl) {
      try {
        const res = await fetch(`${baseUrl}/h2_internal_portal.json?_t=${ts}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data) {
            if (Array.isArray(data.zones)) rfzZones = data.zones;
            if (Array.isArray(data.events)) calEvents = data.events;
            if (data.memos && typeof data.memos === 'object') caseMemos = data.memos;
            if (rfzZones.length === 0) rfzZones = getDefaultRfzZones();
            cacheSharedToLocal();
            renderAllViews();
            if (showFeedback) showToast('클라우드 공유 DB 동기화를 완료했습니다.');
            return;
          }
        }
      } catch (e) {
        if (showFeedback) showToast('클라우드 DB 연결 오류 — 로컬 저장 데이터를 표시합니다.');
      }
    }
  }

  // 로컬 / 정적 폴백 로드
  rfzZones = readLocalJson(STORAGE_KEYS.ZONES, null);
  if (!Array.isArray(rfzZones) || rfzZones.length === 0) {
    rfzZones = await loadInitialJson('./data/rfz_zones.json', getDefaultRfzZones());
  }

  calEvents = readLocalJson(STORAGE_KEYS.EVENTS, null);
  if (!Array.isArray(calEvents)) {
    calEvents = await loadInitialJson('./data/calendar_events.json', []);
  }

  caseMemos = readLocalJson(STORAGE_KEYS.MEMOS, null);
  if (!caseMemos || typeof caseMemos !== 'object') {
    caseMemos = await loadInitialJson('./data/case_memos.json', {});
  }

  cacheSharedToLocal();
  renderAllViews();
  if (showFeedback) showToast('데이터를 새로고침했습니다.');
}

async function loadInitialJson(url, fallback) {
  if (window.location.protocol.startsWith('http')) {
    try {
      const res = await fetch(url + '?_t=' + Date.now(), { cache: 'no-store' });
      if (res.ok) return await res.json();
    } catch (e) {}
  }
  return fallback;
}

function getDefaultRfzZones() {
  return Array.isArray(window.INTERNAL_RFZ_ZONES) ? JSON.parse(JSON.stringify(window.INTERNAL_RFZ_ZONES)) : [];
}

function cacheSharedToLocal() {
  try {
    localStorage.setItem(STORAGE_KEYS.ZONES, JSON.stringify(rfzZones));
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(calEvents));
    localStorage.setItem(STORAGE_KEYS.MEMOS, JSON.stringify(caseMemos));
  } catch (e) {}
}

async function persistSharedResource(kind, payload) {
  cacheSharedToLocal();

  if (syncMode === 'server') {
    try {
      const res = await fetch(`/api/${kind}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Server save failed');
      return true;
    } catch (e) {
      showToast('서버 저장 중 오류 발생 (로컬에 임시 저장됨)');
      return false;
    }
  }

  if (syncMode === 'cloud') {
    const baseUrl = (localStorage.getItem(STORAGE_KEYS.CLOUD_URL) || '').replace(/\/+$/, '');
    if (baseUrl) {
      try {
        await fetch(`${baseUrl}/h2_internal_portal/${kind}.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        return true;
      } catch (e) {
        showToast('클라우드 동기화 오류 (기기에 임시 저장됨)');
        return false;
      }
    }
  }
  return true;
}

function renderAllViews() {
  renderHomeDashboard();
  renderSandboxList();
  renderRfzList();
  renderCalendar();
}

// ============================================================================
// 3. 탭 네비게이션
// ============================================================================
function switchTab(tabName) {
  activeTab = tabName;
  document.querySelectorAll('.tab-panel').forEach(el => {
    el.classList.toggle('active', el.id === `tab-${tabName}`);
  });
  document.querySelectorAll('.bnav-btn, .desktop-nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
  });
  window.scrollTo({ top: 0, behavior: 'instant' });

  if (tabName === 'calendar') renderCalendar();
  if (tabName === 'home') renderHomeDashboard();
}

// ============================================================================
// 4. 홈 대시보드 & 통합 검색 (규제특례 + 규제특구)
// ============================================================================
function renderHomeDashboard() {
  const sTotal = sandboxCases.length;
  const sEnded = sandboxCases.filter(c => c.status === '종료').length;
  const sRevoked = sandboxCases.filter(c => c.status === '승인취소' || c.isRevoked).length;
  const sActive = sTotal - sEnded - sRevoked;

  const rTotal = rfzZones.length;
  const rActive = rfzZones.filter(z => (z.status || '').includes('운영중')).length;
  const rDone = rTotal - rActive;

  const todayStr = toYmd(new Date());
  const ymPrefix = todayStr.slice(0, 7);
  const monthEvents = calEvents.filter(ev => (ev.date || '').startsWith(ymPrefix) || (ev.endDate || '').startsWith(ymPrefix));
  const todayEvents = calEvents.filter(ev => isDateInEventRange(todayStr, ev));

  let memoTaskCount = 0;
  let totalMemoCount = 0;
  const allMemosFlat = [];
  for (const [key, list] of Object.entries(caseMemos || {})) {
    if (Array.isArray(list) && list.length > 0) {
      memoTaskCount++;
      totalMemoCount += list.length;
      list.forEach(m => allMemosFlat.push(Object.assign({ memoKey: key }, m)));
    }
  }

  document.getElementById('homeKpiSandbox').innerHTML = `${sTotal} <small>건</small>`;
  document.getElementById('homeKpiSandboxSub').textContent = `진행중 ${sActive} · 종료 ${sEnded}`;
  document.getElementById('homeKpiRfz').innerHTML = `${rTotal} <small>개</small>`;
  document.getElementById('homeKpiRfzSub').textContent = `운영중 ${rActive} · 완료 ${rDone}`;
  document.getElementById('homeKpiEvents').innerHTML = `${monthEvents.length} <small>건</small>`;
  document.getElementById('homeKpiEventsSub').textContent = `오늘 일정 ${todayEvents.length}건`;
  document.getElementById('homeKpiMemos').innerHTML = `${memoTaskCount} <small>건</small>`;
  document.getElementById('homeKpiMemosSub').textContent = `총 메모 ${totalMemoCount}건`;

  // 다가오는 일정 (오늘 이후 최대 4건)
  const upcoming = calEvents
    .filter(ev => (ev.endDate || ev.date || '') >= todayStr)
    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.startTime || '').localeCompare(b.startTime || ''))
    .slice(0, 4);

  const upBox = document.getElementById('homeUpcomingEvents');
  if (upcoming.length === 0) {
    upBox.innerHTML = `<div class="empty-box" style="padding:1.2rem;">예정된 부서 일정이 없습니다. <br><button type="button" class="btn btn-sm btn-primary" style="margin-top:0.5rem;" onclick="openEventFormModal()">+ 첫 일정 등록</button></div>`;
  } else {
    upBox.innerHTML = upcoming.map(ev => renderEventCardHtml(ev)).join('');
  }

  // 최근 내부 메모 (최신 4건)
  allMemosFlat.sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || ''));
  const recentMemos = allMemosFlat.slice(0, 4);
  const memoBox = document.getElementById('homeRecentMemos');
  if (recentMemos.length === 0) {
    memoBox.innerHTML = `<div class="empty-box" style="padding:1.2rem;">아직 작성된 내부 메모가 없습니다.<br>규제특례 또는 규제특구 상세화면에서 메모를 남겨보세요.</div>`;
  } else {
    memoBox.innerHTML = recentMemos.map(m => {
      const targetInfo = resolveMemoTarget(m.memoKey);
      return `
        <div class="memo-item ${m.pinned ? 'pinned' : ''}" style="cursor:pointer;" onclick="openMemoTarget('${escapeAttr(m.memoKey)}')">
          <div class="memo-item-head">
            <span><span class="badge ${targetInfo.kind === 'rfz' ? 'b-mss' : 'b-motir'}" style="margin-right:4px;">${targetInfo.kind === 'rfz' ? '특구' : '특례'}</span><b class="memo-item-author">${escapeHtml(m.author || '직원')}</b> · ${escapeHtml(m.tag || '메모')}</span>
            <span>${formatShortDateTime(m.updatedAt || m.createdAt)}</span>
          </div>
          <div style="font-size:0.76rem; font-weight:700; color:var(--navy); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(targetInfo.title)}</div>
          <div class="memo-item-body" style="font-size:0.8rem;">${escapeHtml(m.content)}</div>
        </div>
      `;
    }).join('');
  }
}

function handleHomeUnifiedSearch(val) {
  const q = (val || '').trim().toLowerCase();
  const clearBtn = document.getElementById('homeSearchClear');
  const box = document.getElementById('homeSearchResults');
  clearBtn.classList.toggle('show', Boolean(q));

  if (!q) {
    box.classList.remove('open');
    box.innerHTML = '';
    return;
  }

  const rfzMatches = rfzZones.filter(z => {
    const memoTxt = getMemoTextForSearch('rfz', z.id);
    const combined = `${z.round} ${z.region} ${z.title} ${z.area} ${z.operators} ${z.summary} ${z.regulation} ${z.category} ${memoTxt}`.toLowerCase();
    return combined.includes(q);
  }).slice(0, 4);

  const sbMatches = sandboxCases.filter(c => {
    const memoTxt = getMemoTextForSearch('sandbox', c.id);
    const combined = `${c.no} ${c.certNo || ''} ${c.company} ${c.title} ${c.summary} ${c.regulation} ${c.area || ''} ${memoTxt}`.toLowerCase();
    return combined.includes(q);
  }).slice(0, 6);

  if (rfzMatches.length === 0 && sbMatches.length === 0) {
    box.innerHTML = `<div class="home-search-item" style="color:var(--text-muted); cursor:default;">"${escapeHtml(val)}"에 일치하는 규제특례·규제특구가 없습니다.</div>`;
    box.classList.add('open');
    return;
  }

  const html = [];
  rfzMatches.forEach(z => {
    html.push(`
      <div class="home-search-item" onclick="openRfzDetail('${escapeAttr(z.id)}'); clearHomeSearch();">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem;">
          <span class="badge b-mss">규제특구 · 중기부</span>
          <span style="font-size:0.72rem; color:var(--text-muted);">${escapeHtml(z.round)} · ${escapeHtml(z.region)}</span>
        </div>
        <div style="font-size:0.88rem; font-weight:800; color:var(--navy);">${escapeHtml(z.title)}</div>
      </div>
    `);
  });

  sbMatches.forEach(c => {
    html.push(`
      <div class="home-search-item" onclick="openSandboxDetail('${escapeAttr(c.id)}'); clearHomeSearch();">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem;">
          <span class="badge b-motir">규제특례 · 산업부</span>
          <span style="font-size:0.72rem; color:var(--text-muted);">${escapeHtml(c.company)} · ${escapeHtml(c.approvedDate || '-')}</span>
        </div>
        <div style="font-size:0.88rem; font-weight:800; color:var(--navy);">${escapeHtml(c.title)}</div>
      </div>
    `);
  });

  box.innerHTML = html.join('');
  box.classList.add('open');
}

function clearHomeSearch() {
  document.getElementById('homeSearchInput').value = '';
  document.getElementById('homeSearchClear').classList.remove('show');
  document.getElementById('homeSearchResults').classList.remove('open');
}

function openMemoFilteredSandbox() {
  switchTab('sandbox');
  sandboxState.memoOnly = true;
  document.getElementById('chipSandboxMemoOnly').classList.add('active');
  renderSandboxList();
}

// ============================================================================
// 5. 규제특례 (산업통상부) 리스트 & 상세 모달
// ============================================================================
function onSandboxSearch(val) {
  sandboxState.search = val;
  document.getElementById('sandboxSearchClear').classList.toggle('show', Boolean(val.trim()));
  renderSandboxList();
}

function clearSandboxSearch() {
  document.getElementById('sandboxSearchInput').value = '';
  onSandboxSearch('');
}

function setSandboxFilter(kind, val, btn) {
  sandboxState[kind] = val;
  const containerId = kind === 'status' ? 'sandboxStatusChips' : 'sandboxTagChips';
  document.querySelectorAll(`#${containerId} .chip:not(.chip-memo)`).forEach(el => {
    el.classList.toggle('active', el === btn);
  });
  renderSandboxList();
}

function toggleSandboxMemoOnly(btn) {
  sandboxState.memoOnly = !sandboxState.memoOnly;
  btn.classList.toggle('active', sandboxState.memoOnly);
  renderSandboxList();
}

function setSandboxView(mode) {
  sandboxState.view = mode;
  updateSandboxViewButtons();
  renderSandboxList();
}

function updateSandboxViewButtons() {
  const bCard = document.getElementById('btnSandboxCard');
  const bTable = document.getElementById('btnSandboxTable');
  if (bCard) bCard.classList.toggle('active', sandboxState.view === 'cards');
  if (bTable) bTable.classList.toggle('active', sandboxState.view === 'table');
}

function getFilteredSandboxCases() {
  const q = sandboxState.search.trim().toLowerCase();
  const list = sandboxCases.filter(item => {
    if (sandboxState.status !== 'all') {
      const st = item.status || '진행중';
      if (st !== sandboxState.status) return false;
    }
    if (sandboxState.tag !== 'all') {
      const text = `${item.title} ${item.summary} ${item.regulation} ${item.company}`.toLowerCase();
      const pats = sandboxState.tag.toLowerCase().split('|');
      if (!pats.some(p => text.includes(p))) return false;
    }
    if (sandboxState.memoOnly && getMemoCount('sandbox', item.id) === 0) {
      return false;
    }
    if (q) {
      const memoTxt = getMemoTextForSearch('sandbox', item.id);
      const combined = `${item.no} ${item.certNo || ''} ${item.noticeNo || ''} ${item.area || ''} ${item.statusDetail || ''} ${item.title} ${item.company} ${item.summary} ${item.regulation} ${item.approvedDate} ${memoTxt}`.toLowerCase();
      if (!combined.includes(q)) return false;
    }
    return true;
  });

  const sortBy = (document.getElementById('sandboxSortSelect') || {}).value || 'date-desc';
  list.sort((a, b) => {
    if (sortBy === 'date-asc') return (a.approvedDate || '').localeCompare(b.approvedDate || '');
    if (sortBy === 'company-asc') return (a.company || '').localeCompare(b.company || '', 'ko-KR');
    if (sortBy === 'memo-first') {
      const diff = getMemoCount('sandbox', b.id) - getMemoCount('sandbox', a.id);
      if (diff !== 0) return diff;
    }
    return (b.approvedDate || '').localeCompare(a.approvedDate || '') || (a.no - b.no);
  });
  return list;
}

function renderSandboxList() {
  const list = getFilteredSandboxCases();
  document.getElementById('sandboxTotalCnt').textContent = sandboxCases.length;
  document.getElementById('sandboxFilteredCnt').textContent = list.length;

  const cardsEl = document.getElementById('sandboxCardsView');
  const tableWrap = document.getElementById('sandboxTableView');
  const tbody = document.getElementById('sandboxTableBody');
  const emptyEl = document.getElementById('sandboxEmpty');

  if (list.length === 0) {
    cardsEl.innerHTML = '';
    tbody.innerHTML = '';
    cardsEl.style.display = 'none';
    tableWrap.style.display = 'none';
    emptyEl.style.display = 'block';
    return;
  }

  emptyEl.style.display = 'none';

  if (sandboxState.view === 'table') {
    cardsEl.style.display = 'none';
    tableWrap.style.display = 'block';
    tbody.innerHTML = list.map(item => {
      const mCnt = getMemoCount('sandbox', item.id);
      const typeCls = (item.type || '').includes('임시') ? 'b-temp' : 'b-motir';
      return `
        <tr onclick="openSandboxDetail('${escapeAttr(item.id)}')">
          <td style="text-align:center; color:var(--text-muted); font-weight:700;">${item.no}</td>
          <td><span class="badge ${typeCls}">${escapeHtml(item.type || '실증특례')}</span></td>
          <td>${renderSandboxStatusBadge(item)}</td>
          <td style="white-space:nowrap; font-variant-numeric:tabular-nums;">${escapeHtml(item.approvedDate || '-')}</td>
          <td style="font-weight:700;">${escapeHtml(item.company || '-')}</td>
          <td style="font-weight:700; color:var(--navy);">${escapeHtml(item.title || '-')}</td>
          <td>${mCnt > 0 ? `<span class="badge b-memo">📝 ${mCnt}</span>` : '<span style="color:#cbd5e1;">-</span>'}</td>
        </tr>
      `;
    }).join('');
  } else {
    tableWrap.style.display = 'none';
    cardsEl.style.display = 'grid';
    cardsEl.innerHTML = list.map(item => {
      const isEnded = item.status === '종료' || item.status === '승인취소' || item.isRevoked;
      const typeCls = (item.type || '').includes('임시') ? 'b-temp' : 'b-motir';
      const mCnt = getMemoCount('sandbox', item.id);
      return `
        <article class="item-card ${isEnded ? 'is-ended' : ''}" onclick="openSandboxDetail('${escapeAttr(item.id)}')">
          <div class="item-card-top">
            <div class="item-badges">
              <span class="badge ${typeCls}">${escapeHtml(item.type || '실증특례')}</span>
              ${renderSandboxStatusBadge(item)}
              ${item.certNo ? `<span class="badge b-cert">${escapeHtml(item.certNo)}</span>` : ''}
              ${mCnt > 0 ? `<span class="badge b-memo">📝 메모 ${mCnt}</span>` : ''}
            </div>
            <span class="item-date">${escapeHtml(item.approvedDate || '-')}</span>
          </div>
          <div class="item-company">${escapeHtml(item.company || '-')}</div>
          <h3 class="item-title">${escapeHtml(item.title || '-')}</h3>
          <div class="item-summary"><span class="item-summary-clamp">${escapeHtml(item.summary || item.title || '')}</span></div>
          <div class="item-footer">
            <span>연번 #${item.no} · 산업통상부</span>
            <span style="color:var(--blue); font-weight:700;">상세·메모 ›</span>
          </div>
        </article>
      `;
    }).join('');
  }
}

function renderSandboxStatusBadge(item) {
  if (item.status === '승인취소' || item.isRevoked) return '<span class="badge b-revoked">승인취소</span>';
  if (item.status === '종료') {
    const isLaw = (item.statusDetail || '').includes('법령');
    return `<span class="badge ${isLaw ? 'b-law' : 'b-ended'}">${isLaw ? '법령정비 완료' : '실증종료'}</span>`;
  }
  const isExt = (item.statusDetail || '').includes('연장') || item.isExtended;
  return `<span class="badge ${isExt ? 'b-ext' : 'b-active'}">${isExt ? '진행중(연장)' : '실증 진행중'}</span>`;
}

function openSandboxDetail(id) {
  const item = sandboxCases.find(c => c.id === id);
  if (!item) return;
  activeSandboxCase = item;

  const badges = [
    `<span class="badge b-motir" style="background:rgba(255,255,255,0.18); color:#fff; border-color:rgba(255,255,255,0.3);">No. ${item.no}</span>`,
    `<span class="badge ${(item.type || '').includes('임시') ? 'b-temp' : 'b-motir'}">${escapeHtml(item.type || '실증특례')}</span>`,
    renderSandboxStatusBadge(item)
  ];
  if (item.certNo) badges.push(`<span class="badge b-cert">${escapeHtml(item.certNo)}</span>`);

  document.getElementById('cdBadges').innerHTML = badges.join('');
  document.getElementById('cdTitle').textContent = item.title || '-';
  document.getElementById('cdCompany').textContent = item.company || '-';
  document.getElementById('cdDate').textContent = item.approvedDate || '-';
  document.getElementById('cdStatus').textContent = item.statusDetail || item.status || '실증 진행중';
  document.getElementById('cdCert').textContent = [item.certNo, item.noticeNo ? `공고 제${item.noticeNo}호` : ''].filter(Boolean).join(' / ') || '-';
  document.getElementById('cdPeriod').textContent = item.validityPeriod || item.period || '-';
  document.getElementById('cdSource').textContent = item.dataSource || '산업통상부 / KIAT';

  const areaWrap = document.getElementById('cdAreaWrap');
  if (item.area) {
    document.getElementById('cdArea').textContent = item.area;
    areaWrap.style.display = 'block';
  } else {
    areaWrap.style.display = 'none';
  }

  document.getElementById('cdSummary').textContent = item.summary || item.title || '내용 없음';
  document.getElementById('cdRegulation').textContent = item.regulation || '관련 규제 정보 없음';
  document.getElementById('cdConditions').textContent = item.conditions || '부가조건 없음';

  const motirLink = document.getElementById('cdMotirLink');
  if (item.motirUrl) {
    motirLink.href = item.motirUrl;
    motirLink.style.display = 'inline-flex';
  } else {
    motirLink.style.display = 'none';
  }

  document.getElementById('cdMemoInput').value = '';
  renderMemoListFor('sandbox', item.id, 'cdMemoList', 'cdMemoCount');
  openModal('caseDetailModal');
}

function copyActiveSandboxDetail() {
  if (!activeSandboxCase) return;
  const c = activeSandboxCase;
  const memos = getMemos('sandbox', c.id);
  const memoBlock = memos.length > 0
    ? `\n\n[수소신산업안전부 내부 메모]\n` + memos.map(m => `- [${m.tag}] (${m.author}) ${m.content}`).join('\n')
    : '';
  const text = `[규제특례(산업통상부) 상세]\n- 과제명: ${c.title}\n- 기업/기관: ${c.company}\n- 구분/상태: ${c.type} / ${c.statusDetail || c.status}\n- 승인일: ${c.approvedDate}\n- 실증구역: ${c.area || '-'}\n- 주요내용: ${c.summary}${memoBlock}`;
  copyToClipboard(text, '규제특례 상세 및 메모가 복사되었습니다.');
}

function exportSandboxCSV() {
  const list = getFilteredSandboxCases();
  if (!list.length) return showToast('내보낼 데이터가 없습니다.');
  const headers = ['연번', '구분', '상태', '승인일', '기업/기관', '과제명', '확인서번호', '실증구역', '내부메모'];
  const rows = list.map(c => {
    const memos = getMemos('sandbox', c.id).map(m => `[${m.tag}/${m.author}] ${m.content}`).join(' | ');
    return [c.no, c.type, c.statusDetail || c.status, c.approvedDate, c.company, c.title, c.certNo || '-', c.area || '-', memos];
  });
  downloadCsv(`수소_규제특례_내부관리_${toYmd(new Date())}.csv`, headers, rows);
}

// ============================================================================
// 6. 규제자유특구 (중소벤처기업부) 조회 + CRUD 관리 (요구사항 1)
// ============================================================================
function onRfzSearch(val) {
  rfzState.search = val;
  document.getElementById('rfzSearchClear').classList.toggle('show', Boolean(val.trim()));
  renderRfzList();
}

function clearRfzSearch() {
  document.getElementById('rfzSearchInput').value = '';
  onRfzSearch('');
}

function setRfzFilter(kind, val, btn) {
  rfzState[kind] = val;
  const containerId = kind === 'status' ? 'rfzStatusChips' : 'rfzRegionChips';
  document.querySelectorAll(`#${containerId} .chip:not(.chip-memo)`).forEach(el => {
    el.classList.toggle('active', el === btn);
  });
  renderRfzList();
}

function toggleRfzMemoOnly(btn) {
  rfzState.memoOnly = !rfzState.memoOnly;
  btn.classList.toggle('active', rfzState.memoOnly);
  renderRfzList();
}

function getFilteredRfzZones() {
  const q = rfzState.search.trim().toLowerCase();
  return rfzZones.filter(z => {
    if (rfzState.status !== 'all') {
      if (rfzState.status === '운영중') {
        if (!(z.status || '').includes('운영중')) return false;
      } else if (z.status !== rfzState.status) {
        return false;
      }
    }
    if (rfzState.region !== 'all' && z.region !== rfzState.region) return false;
    if (rfzState.memoOnly && getMemoCount('rfz', z.id) === 0) return false;
    if (q) {
      const memoTxt = getMemoTextForSearch('rfz', z.id);
      const combined = `${z.round} ${z.region} ${z.title} ${z.area} ${z.leadOrg} ${z.operators} ${z.category} ${z.summary} ${z.regulation} ${z.outcomes || ''} ${memoTxt}`.toLowerCase();
      if (!combined.includes(q)) return false;
    }
    return true;
  });
}

function renderRfzList() {
  const list = getFilteredRfzZones();
  document.getElementById('rfzTotalCnt').textContent = rfzZones.length;
  document.getElementById('rfzFilteredCnt').textContent = list.length;

  const cardsEl = document.getElementById('rfzCardsView');
  const emptyEl = document.getElementById('rfzEmpty');
  if (list.length === 0) {
    cardsEl.innerHTML = '';
    emptyEl.style.display = 'block';
    return;
  }
  emptyEl.style.display = 'none';

  cardsEl.innerHTML = list.map(z => {
    const mCnt = getMemoCount('rfz', z.id);
    const stCls = (z.status || '').includes('운영중') ? 'b-active' : ((z.status || '').includes('법령') ? 'b-law' : 'b-ended');
    return `
      <article class="item-card rfz-card" onclick="openRfzDetail('${escapeAttr(z.id)}')">
        <div class="item-card-top">
          <div class="item-badges">
            <span class="badge b-mss">${escapeHtml(z.round || '특구')}</span>
            <span class="badge ${stCls}">${escapeHtml(z.status || '운영중')}</span>
            <span class="badge b-cert">${escapeHtml(z.region || '-')}</span>
            ${mCnt > 0 ? `<span class="badge b-memo">📝 메모 ${mCnt}</span>` : ''}
          </div>
          <span class="item-date">${escapeHtml(z.category || '수소특구')}</span>
        </div>
        <h3 class="item-title">${escapeHtml(z.title)}</h3>
        <div class="item-company">📍 ${escapeHtml(z.area || z.region)}</div>
        <div class="item-summary"><span class="item-summary-clamp">${escapeHtml(z.summary || '')}</span></div>
        <div class="item-footer">
          <span>기간: ${escapeHtml(z.period || '-')}</span>
          <span style="color:var(--purple); font-weight:700;">상세·관리·메모 ›</span>
        </div>
      </article>
    `;
  }).join('');
}

function openRfzDetail(id) {
  const z = rfzZones.find(item => item.id === id);
  if (!z) return;
  activeRfzZone = z;

  const stCls = (z.status || '').includes('운영중') ? 'b-active' : ((z.status || '').includes('법령') ? 'b-law' : 'b-ended');
  document.getElementById('rdBadges').innerHTML = `
    <span class="badge b-mss" style="background:rgba(255,255,255,0.2); color:#fff; border-color:rgba(255,255,255,0.35);">중소벤처기업부</span>
    <span class="badge b-cert">${escapeHtml(z.round || '-')}</span>
    <span class="badge ${stCls}">${escapeHtml(z.status || '운영중')}</span>
  `;
  document.getElementById('rdTitle').textContent = z.title || '-';
  document.getElementById('rdRound').textContent = `${z.round || '-'} (중소벤처기업부)`;
  document.getElementById('rdRegion').textContent = z.region || '-';
  document.getElementById('rdStatus').textContent = z.statusDetail || z.status || '-';
  document.getElementById('rdPeriod').textContent = z.period || '-';
  document.getElementById('rdLeadOrg').textContent = z.leadOrg || '-';
  document.getElementById('rdCategory').textContent = z.category || '-';
  document.getElementById('rdArea').textContent = z.area || '-';
  document.getElementById('rdOperators').textContent = z.operators || '-';

  let summaryText = z.summary || '';
  if (Array.isArray(z.projects) && z.projects.length > 0) {
    summaryText += '\n\n[세부 실증특례 사업]\n' + z.projects.map((p, i) => `${i + 1}. ${p}`).join('\n');
  }
  document.getElementById('rdSummary').textContent = summaryText || '-';
  document.getElementById('rdRegulation').textContent = z.regulation || '-';
  document.getElementById('rdOutcomes').textContent =
    [z.conditions ? `[안전조건]\n${z.conditions}` : '', z.outcomes ? `[추진성과 및 비고]\n${z.outcomes}` : '']
      .filter(Boolean).join('\n\n') || '-';
  document.getElementById('rdSourceLink').href = z.sourceUrl || 'https://www.rfz.go.kr';

  document.getElementById('rdMemoInput').value = '';
  renderMemoListFor('rfz', z.id, 'rdMemoList', 'rdMemoCount');
  openModal('rfzDetailModal');
}

function openRfzFormModal(zoneToEdit = null) {
  document.getElementById('rfzFormTitle').textContent = zoneToEdit ? '규제자유특구 정보 수정' : '신규 규제자유특구 등록';
  document.getElementById('rfzEditId').value = zoneToEdit ? zoneToEdit.id : '';
  document.getElementById('rfzTitleInput').value = zoneToEdit ? (zoneToEdit.title || '') : '';
  document.getElementById('rfzRoundInput').value = zoneToEdit ? (zoneToEdit.round || '') : '제12차';
  document.getElementById('rfzRegionInput').value = zoneToEdit ? (zoneToEdit.region || '경상남도') : '경상남도';
  document.getElementById('rfzStatusInput').value = zoneToEdit ? (zoneToEdit.status || '운영중') : '운영중';
  document.getElementById('rfzPeriodInput').value = zoneToEdit ? (zoneToEdit.period || '') : '';
  document.getElementById('rfzLeadOrgInput').value = zoneToEdit ? (zoneToEdit.leadOrg || '') : '';
  document.getElementById('rfzCategoryInput').value = zoneToEdit ? (zoneToEdit.category || '') : '';
  document.getElementById('rfzAreaInput').value = zoneToEdit ? (zoneToEdit.area || '') : '';
  document.getElementById('rfzOperatorsInput').value = zoneToEdit ? (zoneToEdit.operators || '') : '';
  document.getElementById('rfzSummaryInput').value = zoneToEdit ? (zoneToEdit.summary || '') : '';
  document.getElementById('rfzRegulationInput').value = zoneToEdit ? (zoneToEdit.regulation || '') : '';
  document.getElementById('rfzOutcomesInput').value = zoneToEdit ? (zoneToEdit.outcomes || '') : '';
  openModal('rfzFormModal');
}

function editActiveRfz() {
  if (!activeRfzZone) return;
  const target = activeRfzZone;
  closeModal('rfzDetailModal');
  openRfzFormModal(target);
}

async function submitRfzForm(e) {
  e.preventDefault();
  const editId = document.getElementById('rfzEditId').value;
  const status = document.getElementById('rfzStatusInput').value;
  const payload = {
    id: editId || `RFZ-CUSTOM-${Date.now()}`,
    ministry: '중소벤처기업부',
    round: document.getElementById('rfzRoundInput').value.trim(),
    region: document.getElementById('rfzRegionInput').value,
    title: document.getElementById('rfzTitleInput').value.trim(),
    status,
    statusDetail: status,
    period: document.getElementById('rfzPeriodInput').value.trim(),
    leadOrg: document.getElementById('rfzLeadOrgInput').value.trim(),
    category: document.getElementById('rfzCategoryInput').value.trim() || '수소·신에너지',
    area: document.getElementById('rfzAreaInput').value.trim(),
    operators: document.getElementById('rfzOperatorsInput').value.trim(),
    summary: document.getElementById('rfzSummaryInput').value.trim(),
    regulation: document.getElementById('rfzRegulationInput').value.trim(),
    outcomes: document.getElementById('rfzOutcomesInput').value.trim(),
    sourceUrl: 'https://www.rfz.go.kr',
    updatedAt: new Date().toISOString()
  };

  if (editId) {
    const idx = rfzZones.findIndex(z => z.id === editId);
    if (idx >= 0) {
      rfzZones[idx] = Object.assign({}, rfzZones[idx], payload);
    }
  } else {
    payload.no = rfzZones.length + 1;
    rfzZones.unshift(payload);
  }

  await persistSharedResource('zones', rfzZones);
  closeModal('rfzFormModal');
  renderAllViews();
  showToast(editId ? '규제자유특구 정보가 수정되었습니다.' : '신규 규제자유특구가 등록되었습니다.');
}

async function deleteActiveRfz() {
  if (!activeRfzZone) return;
  if (!confirm(`"${activeRfzZone.title}" 규제자유특구를 목록에서 삭제하시겠습니까?`)) return;
  rfzZones = rfzZones.filter(z => z.id !== activeRfzZone.id);
  await persistSharedResource('zones', rfzZones);
  closeModal('rfzDetailModal');
  renderAllViews();
  showToast('규제자유특구가 삭제되었습니다.');
}

function exportRfzCSV() {
  const list = getFilteredRfzZones();
  if (!list.length) return showToast('내보낼 규제특구 데이터가 없습니다.');
  const headers = ['차수', '지역', '특구명', '상태', '지정기간', '주관기관', '실증구역', '주요사업자', '개요', '관련규제', '내부메모'];
  const rows = list.map(z => {
    const memos = getMemos('rfz', z.id).map(m => `[${m.tag}/${m.author}] ${m.content}`).join(' | ');
    return [z.round, z.region, z.title, z.status, z.period, z.leadOrg, z.area, z.operators, z.summary, z.regulation, memos];
  });
  downloadCsv(`수소_규제자유특구_중기부_${toYmd(new Date())}.csv`, headers, rows);
}

// ============================================================================
// 7. 특례·특구 내부 메모 관리 (요구사항 4)
// ============================================================================
function makeMemoKey(kind, id) {
  return `${kind}:${id}`;
}

function getMemos(kind, id) {
  const list = caseMemos[makeMemoKey(kind, id)];
  return Array.isArray(list) ? list : [];
}

function getMemoCount(kind, id) {
  return getMemos(kind, id).length;
}

function getMemoTextForSearch(kind, id) {
  return getMemos(kind, id).map(m => `${m.tag || ''} ${m.author || ''} ${m.content || ''}`).join(' ');
}

function resolveMemoTarget(memoKey) {
  const [kind, ...rest] = memoKey.split(':');
  const id = rest.join(':');
  if (kind === 'rfz') {
    const z = rfzZones.find(item => item.id === id);
    return { kind: 'rfz', id, title: z ? z.title : '(삭제된 특구)' };
  }
  const c = sandboxCases.find(item => item.id === id);
  return { kind: 'sandbox', id, title: c ? c.title : '(과제)' };
}

function openMemoTarget(memoKey) {
  const t = resolveMemoTarget(memoKey);
  if (t.kind === 'rfz') openRfzDetail(t.id);
  else openSandboxDetail(t.id);
}

function renderMemoListFor(kind, id, listElId, countElId) {
  const memos = getMemos(kind, id).slice().sort((a, b) => {
    if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
    return (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '');
  });

  document.getElementById(countElId).textContent = memos.length;
  const container = document.getElementById(listElId);

  if (memos.length === 0) {
    container.innerHTML = `<div style="font-size:0.78rem; color:#a16207; text-align:center; padding:0.55rem 0;">등록된 내부 메모가 없습니다. 첫 메모를 작성해 부서원과 공유해 보세요.</div>`;
    return;
  }

  container.innerHTML = memos.map(m => `
    <div class="memo-item ${m.pinned ? 'pinned' : ''}">
      <div class="memo-item-head">
        <div>
          ${m.pinned ? '<span title="상단 고정">⭐ </span>' : ''}
          <span class="badge b-memo" style="margin-right:4px;">${escapeHtml(m.tag || '메모')}</span>
          <span class="memo-item-author">${escapeHtml(m.author || '직원')}</span>
          <span> · ${formatShortDateTime(m.updatedAt || m.createdAt)}</span>
        </div>
        <div class="memo-item-actions">
          <button type="button" class="memo-icon-btn" onclick="toggleMemoPin('${kind}','${escapeAttr(id)}','${escapeAttr(m.id)}')" title="상단 고정">${m.pinned ? '고정해제' : '고정'}</button>
          <button type="button" class="memo-icon-btn" onclick="editItemMemo('${kind}','${escapeAttr(id)}','${escapeAttr(m.id)}')">수정</button>
          <button type="button" class="memo-icon-btn" style="color:var(--red);" onclick="deleteItemMemo('${kind}','${escapeAttr(id)}','${escapeAttr(m.id)}')">삭제</button>
        </div>
      </div>
      <div class="memo-item-body">${escapeHtml(m.content)}</div>
    </div>
  `).join('');
}

async function saveItemMemo(kind) {
  const item = kind === 'rfz' ? activeRfzZone : activeSandboxCase;
  if (!item) return;

  const inputEl = document.getElementById(kind === 'rfz' ? 'rdMemoInput' : 'cdMemoInput');
  const tagEl = document.getElementById(kind === 'rfz' ? 'rdMemoTag' : 'cdMemoTag');
  const content = (inputEl.value || '').trim();
  if (!content) {
    showToast('메모 내용을 입력해 주세요.');
    inputEl.focus();
    return;
  }

  const key = makeMemoKey(kind, item.id);
  if (!Array.isArray(caseMemos[key])) caseMemos[key] = [];

  caseMemos[key].unshift({
    id: `MEMO-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tag: tagEl.value || '일반메모',
    content,
    author: currentUser ? currentUser.name : '내부직원',
    authorRole: currentUser ? (currentUser.role || '') : '',
    pinned: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  inputEl.value = '';
  await persistSharedResource('memos', caseMemos);
  renderMemoListFor(kind, item.id, kind === 'rfz' ? 'rdMemoList' : 'cdMemoList', kind === 'rfz' ? 'rdMemoCount' : 'cdMemoCount');
  renderAllViews();
  showToast('내부 메모가 저장되었습니다.');
}

async function toggleMemoPin(kind, itemId, memoId) {
  const key = makeMemoKey(kind, itemId);
  const list = caseMemos[key] || [];
  const target = list.find(m => m.id === memoId);
  if (!target) return;
  target.pinned = !target.pinned;
  await persistSharedResource('memos', caseMemos);
  renderMemoListFor(kind, itemId, kind === 'rfz' ? 'rdMemoList' : 'cdMemoList', kind === 'rfz' ? 'rdMemoCount' : 'cdMemoCount');
  renderHomeDashboard();
}

async function editItemMemo(kind, itemId, memoId) {
  const key = makeMemoKey(kind, itemId);
  const list = caseMemos[key] || [];
  const target = list.find(m => m.id === memoId);
  if (!target) return;
  const updated = prompt('메모 내용을 수정하세요:', target.content);
  if (updated === null || !updated.trim()) return;
  target.content = updated.trim();
  target.updatedAt = new Date().toISOString();
  await persistSharedResource('memos', caseMemos);
  renderMemoListFor(kind, itemId, kind === 'rfz' ? 'rdMemoList' : 'cdMemoList', kind === 'rfz' ? 'rdMemoCount' : 'cdMemoCount');
  renderAllViews();
  showToast('메모가 수정되었습니다.');
}

async function deleteItemMemo(kind, itemId, memoId) {
  if (!confirm('이 내부 메모를 삭제하시겠습니까?')) return;
  const key = makeMemoKey(kind, itemId);
  caseMemos[key] = (caseMemos[key] || []).filter(m => m.id !== memoId);
  if (caseMemos[key].length === 0) delete caseMemos[key];
  await persistSharedResource('memos', caseMemos);
  renderMemoListFor(kind, itemId, kind === 'rfz' ? 'rdMemoList' : 'cdMemoList', kind === 'rfz' ? 'rdMemoCount' : 'cdMemoCount');
  renderAllViews();
  showToast('메모가 삭제되었습니다.');
}

// ============================================================================
// 8. 부서 공유 캘린더 (요구사항 3)
// ============================================================================
function setCalCategoryFilter(cat, btn) {
  calCategoryFilter = cat;
  document.querySelectorAll('#calCatChips .chip').forEach(el => el.classList.toggle('active', el === btn));
  renderCalendar();
}

function moveCalMonth(delta) {
  calViewMonth += delta;
  if (calViewMonth < 0) { calViewMonth = 11; calViewYear--; }
  if (calViewMonth > 11) { calViewMonth = 0; calViewYear++; }
  renderCalendar();
}

function jumpCalToday() {
  const now = new Date();
  calViewYear = now.getFullYear();
  calViewMonth = now.getMonth();
  selectedCalDate = toYmd(now);
  renderCalendar();
}

function selectCalDate(ymd) {
  selectedCalDate = ymd;
  renderCalendar();
}

function getFilteredCalEvents() {
  return calEvents.filter(ev => calCategoryFilter === 'all' || ev.category === calCategoryFilter);
}

function isDateInEventRange(ymd, ev) {
  const start = ev.date || '';
  const end = ev.endDate || start;
  return start && ymd >= start && ymd <= end;
}

function renderCalendar() {
  const filtered = getFilteredCalEvents();
  const titleEl = document.getElementById('calMonthTitle');
  if (titleEl) titleEl.textContent = `${calViewYear}년 ${calViewMonth + 1}월`;

  const gridEl = document.getElementById('calGrid');
  if (!gridEl) return;

  const firstDay = new Date(calViewYear, calViewMonth, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(calViewYear, calViewMonth + 1, 0).getDate();
  const prevMonthDays = new Date(calViewYear, calViewMonth, 0).getDate();
  const todayStr = toYmd(new Date());

  const cells = [];
  // 이전 달 채우기
  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const prevDate = new Date(calViewYear, calViewMonth - 1, d);
    cells.push({ ymd: toYmd(prevDate), day: d, other: true, dow: prevDate.getDay() });
  }
  // 현재 달
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(calViewYear, calViewMonth, d);
    cells.push({ ymd: toYmd(dt), day: d, other: false, dow: dt.getDay() });
  }
  // 다음 달 채우기 (최대 42칸)
  const remain = (7 - (cells.length % 7)) % 7;
  for (let d = 1; d <= remain; d++) {
    const nextDate = new Date(calViewYear, calViewMonth + 1, d);
    cells.push({ ymd: toYmd(nextDate), day: d, other: true, dow: nextDate.getDay() });
  }

  gridEl.innerHTML = cells.map(c => {
    const dayEvents = filtered.filter(ev => isDateInEventRange(c.ymd, ev));
    const dots = dayEvents.slice(0, 4).map(ev => {
      const meta = EVENT_CATEGORIES[ev.category] || EVENT_CATEGORIES.etc;
      return `<span class="cal-dot ${meta.dotClass}"></span>`;
    }).join('');
    const classes = [
      'cal-cell',
      c.other ? 'other-month' : '',
      c.dow === 0 ? 'sun' : '',
      c.dow === 6 ? 'sat' : '',
      c.ymd === todayStr ? 'today' : '',
      c.ymd === selectedCalDate ? 'selected' : ''
    ].filter(Boolean).join(' ');
    return `
      <button type="button" class="${classes}" onclick="selectCalDate('${c.ymd}')">
        <span class="cal-day-num">${c.day}</span>
        <span class="cal-dots">${dots}</span>
      </button>
    `;
  }).join('');

  // 선택일 일정
  document.getElementById('calSelectedDayTitle').textContent = `📌 ${selectedCalDate} 일정`;
  const selEvents = filtered
    .filter(ev => isDateInEventRange(selectedCalDate, ev))
    .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

  const selListEl = document.getElementById('calSelectedDayList');
  if (selEvents.length === 0) {
    selListEl.innerHTML = `<div class="empty-box" style="padding:1.1rem;">선택한 날짜에 등록된 일정이 없습니다.</div>`;
  } else {
    selListEl.innerHTML = selEvents.map(ev => renderEventCardHtml(ev)).join('');
  }

  // 이번 달 전체 일정
  const ymPrefix = `${calViewYear}-${String(calViewMonth + 1).padStart(2, '0')}`;
  const monthEvents = filtered
    .filter(ev => (ev.date || '').startsWith(ymPrefix) || (ev.endDate || '').startsWith(ymPrefix))
    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.startTime || '').localeCompare(b.startTime || ''));

  document.getElementById('calMonthTotalCnt').textContent = monthEvents.length;
  const mListEl = document.getElementById('calMonthAllList');
  if (monthEvents.length === 0) {
    mListEl.innerHTML = `<div class="empty-box" style="padding:1rem;">이번 달 일정이 없습니다.</div>`;
  } else {
    mListEl.innerHTML = monthEvents.map(ev => renderEventCardHtml(ev)).join('');
  }
}

function renderEventCardHtml(ev) {
  const cat = EVENT_CATEGORIES[ev.category] || EVENT_CATEGORIES.etc;
  const datePart = ev.endDate && ev.endDate !== ev.date ? `${ev.date} ~ ${ev.endDate}` : ev.date;
  const timePart = ev.allDay ? '종일' : `${ev.startTime || ''}${ev.endTime ? ' ~ ' + ev.endTime : ''}`;
  return `
    <div class="event-card ${cat.cardClass}" onclick="openEventDetail('${escapeAttr(ev.id)}')">
      <div class="event-card-top">
        <span class="badge ${cat.badgeClass}">${cat.label}</span>
        <span style="font-size:0.73rem; font-weight:700; color:var(--text-muted); font-variant-numeric:tabular-nums;">${escapeHtml(datePart)} ${escapeHtml(timePart)}</span>
      </div>
      <div class="event-title">${escapeHtml(ev.title)}</div>
      <div class="event-meta">
        <span>👤 ${escapeHtml(ev.owner || '-')}</span>
        ${ev.location ? `<span>📍 ${escapeHtml(ev.location)}</span>` : ''}
        ${ev.linkedTitle ? `<span style="color:var(--blue); font-weight:700;">🔗 ${escapeHtml(ev.linkedTitle.slice(0, 22))}${ev.linkedTitle.length > 22 ? '…' : ''}</span>` : ''}
      </div>
    </div>
  `;
}

function populateEventLinkedSelect(selectedVal = '') {
  const sel = document.getElementById('evtLinkedSelect');
  const opts = ['<option value="">연계 과제 없음</option>'];
  if (rfzZones.length > 0) {
    opts.push('<optgroup label="🏛️ 규제자유특구 (중소벤처기업부)">');
    rfzZones.forEach(z => {
      const val = `rfz::${z.id}`;
      opts.push(`<option value="${escapeAttr(val)}">[특구] ${escapeHtml(z.title)}</option>`);
    });
    opts.push('</optgroup>');
  }
  if (sandboxCases.length > 0) {
    opts.push('<optgroup label="📘 규제특례 (산업통상부 · 최근순)">');
    sandboxCases.slice(0, 60).forEach(c => {
      const val = `sandbox::${c.id}`;
      opts.push(`<option value="${escapeAttr(val)}">[#${c.no}] ${escapeHtml(c.title.slice(0, 42))}</option>`);
    });
    opts.push('</optgroup>');
  }
  sel.innerHTML = opts.join('');
  sel.value = selectedVal;
}

function openEventFormModal(eventToEdit = null, presetDate = null, presetLink = null) {
  document.getElementById('eventFormTitle').textContent = eventToEdit ? '일정 수정' : '새 부서 일정 등록';
  document.getElementById('evtEditId').value = eventToEdit ? eventToEdit.id : '';
  document.getElementById('evtTitle').value = eventToEdit ? (eventToEdit.title || '') : (presetLink ? `[점검/협의] ${presetLink.title}` : '');
  document.getElementById('evtCategory').value = eventToEdit ? (eventToEdit.category || 'field') : 'field';
  document.getElementById('evtOwner').value = eventToEdit ? (eventToEdit.owner || '') : (currentUser ? currentUser.name : '');
  const baseDate = eventToEdit ? eventToEdit.date : (presetDate || selectedCalDate || toYmd(new Date()));
  document.getElementById('evtDate').value = baseDate;
  document.getElementById('evtEndDate').value = eventToEdit ? (eventToEdit.endDate || baseDate) : baseDate;
  document.getElementById('evtAllDay').checked = eventToEdit ? Boolean(eventToEdit.allDay) : false;
  document.getElementById('evtStartTime').value = eventToEdit ? (eventToEdit.startTime || '10:00') : '10:00';
  document.getElementById('evtEndTime').value = eventToEdit ? (eventToEdit.endTime || '12:00') : '12:00';
  document.getElementById('evtLocation').value = eventToEdit ? (eventToEdit.location || '') : '';
  document.getElementById('evtParticipants').value = eventToEdit ? (eventToEdit.participants || '') : '';
  document.getElementById('evtDesc').value = eventToEdit ? (eventToEdit.description || '') : '';

  const linkedVal = eventToEdit && eventToEdit.linkedId
    ? `${eventToEdit.linkedType}::${eventToEdit.linkedId}`
    : (presetLink ? `${presetLink.type}::${presetLink.id}` : '');
  populateEventLinkedSelect(linkedVal);
  toggleEventTimeFields();
  openModal('eventFormModal');
}

function createEventFromActiveItem(kind) {
  const item = kind === 'rfz' ? activeRfzZone : activeSandboxCase;
  if (!item) return;
  closeModal(kind === 'rfz' ? 'rfzDetailModal' : 'caseDetailModal');
  openEventFormModal(null, toYmd(new Date()), { type: kind, id: item.id, title: item.title });
}

function toggleEventTimeFields() {
  const allDay = document.getElementById('evtAllDay').checked;
  document.getElementById('evtTimeRow').style.display = allDay ? 'none' : 'grid';
}

async function submitEventForm(e) {
  e.preventDefault();
  const editId = document.getElementById('evtEditId').value;
  const date = document.getElementById('evtDate').value;
  let endDate = document.getElementById('evtEndDate').value || date;
  if (endDate < date) endDate = date;

  const linkedRaw = document.getElementById('evtLinkedSelect').value || '';
  let linkedType = '', linkedId = '', linkedTitle = '';
  if (linkedRaw.includes('::')) {
    const [lt, ...rest] = linkedRaw.split('::');
    linkedType = lt;
    linkedId = rest.join('::');
    if (lt === 'rfz') {
      const z = rfzZones.find(item => item.id === linkedId);
      linkedTitle = z ? z.title : '';
    } else {
      const c = sandboxCases.find(item => item.id === linkedId);
      linkedTitle = c ? c.title : '';
    }
  }

  const allDay = document.getElementById('evtAllDay').checked;
  const payload = {
    id: editId || `EVT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: document.getElementById('evtTitle').value.trim(),
    category: document.getElementById('evtCategory').value,
    owner: document.getElementById('evtOwner').value.trim() || (currentUser ? currentUser.name : '직원'),
    date,
    endDate,
    allDay,
    startTime: allDay ? '' : document.getElementById('evtStartTime').value,
    endTime: allDay ? '' : document.getElementById('evtEndTime').value,
    location: document.getElementById('evtLocation').value.trim(),
    participants: document.getElementById('evtParticipants').value.trim(),
    linkedType,
    linkedId,
    linkedTitle,
    description: document.getElementById('evtDesc').value.trim(),
    updatedAt: new Date().toISOString()
  };

  if (editId) {
    const idx = calEvents.findIndex(ev => ev.id === editId);
    if (idx >= 0) calEvents[idx] = Object.assign({}, calEvents[idx], payload);
  } else {
    payload.createdAt = new Date().toISOString();
    calEvents.push(payload);
  }

  selectedCalDate = date;
  const parts = date.split('-');
  if (parts.length === 3) {
    calViewYear = parseInt(parts[0], 10);
    calViewMonth = parseInt(parts[1], 10) - 1;
  }

  await persistSharedResource('events', calEvents);
  closeModal('eventFormModal');
  renderAllViews();
  showToast(editId ? '부서 일정이 수정되었습니다.' : '부서 일정이 등록·공유되었습니다.');
}

function openEventDetail(id) {
  const ev = calEvents.find(item => item.id === id);
  if (!ev) return;
  activeEventItem = ev;

  const cat = EVENT_CATEGORIES[ev.category] || EVENT_CATEGORIES.etc;
  document.getElementById('edBadges').innerHTML = `<span class="badge ${cat.badgeClass}">${cat.label}</span>`;
  document.getElementById('edTitle').textContent = ev.title;
  const dtText = `${ev.date}${ev.endDate && ev.endDate !== ev.date ? ' ~ ' + ev.endDate : ''} ${ev.allDay ? '(종일)' : `${ev.startTime || ''} ~ ${ev.endTime || ''}`}`;
  document.getElementById('edDateTime').textContent = dtText;
  document.getElementById('edLocation').textContent = ev.location || '-';
  document.getElementById('edOwner').textContent = ev.owner || '-';
  document.getElementById('edParticipants').textContent = ev.participants || '-';
  document.getElementById('edDesc').textContent = ev.description || '상세 메모가 없습니다.';

  const linkWrap = document.getElementById('edLinkedWrap');
  const linkBtn = document.getElementById('edLinkedBtn');
  if (ev.linkedId && ev.linkedTitle) {
    linkWrap.style.display = 'block';
    linkBtn.innerHTML = `<span>${ev.linkedType === 'rfz' ? '🏛️ [특구]' : '📘 [특례]'} ${escapeHtml(ev.linkedTitle)}</span><span>열기 ›</span>`;
    linkBtn.onclick = () => {
      closeModal('eventDetailModal');
      if (ev.linkedType === 'rfz') openRfzDetail(ev.linkedId);
      else openSandboxDetail(ev.linkedId);
    };
  } else {
    linkWrap.style.display = 'none';
  }
  openModal('eventDetailModal');
}

function editActiveEvent() {
  if (!activeEventItem) return;
  const ev = activeEventItem;
  closeModal('eventDetailModal');
  openEventFormModal(ev);
}

async function deleteActiveEvent() {
  if (!activeEventItem) return;
  if (!confirm(`"${activeEventItem.title}" 일정을 삭제하시겠습니까?`)) return;
  calEvents = calEvents.filter(ev => ev.id !== activeEventItem.id);
  await persistSharedResource('events', calEvents);
  closeModal('eventDetailModal');
  renderAllViews();
  showToast('일정이 삭제되었습니다.');
}

function shareActiveEventText() {
  if (!activeEventItem) return;
  const ev = activeEventItem;
  const cat = EVENT_CATEGORIES[ev.category] || EVENT_CATEGORIES.etc;
  const timeStr = ev.allDay ? '종일' : `${ev.startTime || ''}~${ev.endTime || ''}`;
  const text =
    `[수소신산업안전부 일정 공유]\n` +
    `• 제목: ${ev.title} (${cat.label})\n` +
    `• 일시: ${ev.date}${ev.endDate && ev.endDate !== ev.date ? ' ~ ' + ev.endDate : ''} ${timeStr}\n` +
    `• 장소: ${ev.location || '-'}\n` +
    `• 담당/참여: ${ev.owner}${ev.participants ? ' / ' + ev.participants : ''}\n` +
    (ev.linkedTitle ? `• 연계과제: ${ev.linkedTitle}\n` : '') +
    (ev.description ? `• 내용: ${ev.description}` : '');

  if (navigator.share) {
    navigator.share({ title: `[수소신산업안전부] ${ev.title}`, text }).catch(() => {
      copyToClipboard(text, '일정 공유 텍스트가 클립보드에 복사되었습니다.');
    });
  } else {
    copyToClipboard(text, '일정 공유 텍스트가 클립보드에 복사되었습니다.');
  }
}

function downloadActiveEventICS() {
  if (!activeEventItem) return;
  const ev = activeEventItem;
  const fmtDate = (d, t) => {
    const cleanD = (d || toYmd(new Date())).replace(/-/g, '');
    if (!t) return cleanD;
    return `${cleanD}T${t.replace(/:/g, '')}00`;
  };
  const dtStart = ev.allDay ? `DTSTART;VALUE=DATE:${fmtDate(ev.date)}` : `DTSTART;TZID=Asia/Seoul:${fmtDate(ev.date, ev.startTime || '09:00')}`;
  const dtEnd = ev.allDay ? `DTEND;VALUE=DATE:${fmtDate(ev.endDate || ev.date)}` : `DTEND;TZID=Asia/Seoul:${fmtDate(ev.endDate || ev.date, ev.endTime || '18:00')}`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KGS//H2 Internal Portal//KO',
    'BEGIN:VEVENT',
    `UID:${ev.id}@kgs-h2-internal`,
    dtStart,
    dtEnd,
    `SUMMARY:${ev.title}`,
    `LOCATION:${ev.location || ''}`,
    `DESCRIPTION:${(ev.description || '').replace(/\n/g, '\\n')}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${ev.date}_${ev.title.slice(0, 20)}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  showToast('캘린더 파일(.ics)을 다운로드했습니다.');
}

// ============================================================================
// 9. 상세 지역(시·군) 날씨 + KGS 본사 / 수소안전기술원(완주군 봉동읍) (요구사항 2)
// ============================================================================
function loadWeatherPrefs() {
  const savedSel = readLocalJson(STORAGE_KEYS.WEATHER_SEL, null);
  if (savedSel && savedSel.lat && savedSel.lon) {
    selectedWeatherRegion = savedSel;
  } else {
    selectedWeatherRegion = window.findWeatherRegionById('kgs_hq');
  }
  const savedFavs = readLocalJson(STORAGE_KEYS.WEATHER_FAVS, null);
  if (Array.isArray(savedFavs) && savedFavs.length > 0) {
    weatherFavorites = savedFavs;
  }
}

function initWeatherSelectors() {
  const provSel = document.getElementById('weatherProvinceSelect');
  if (!provSel) return;
  const provinces = Object.keys(window.KOREA_WEATHER_REGIONS);
  provSel.innerHTML = provinces.map(p => `<option value="${escapeAttr(p)}">${escapeHtml(p)}</option>`).join('');

  const curProv = selectedWeatherRegion && selectedWeatherRegion.province && window.KOREA_WEATHER_REGIONS[selectedWeatherRegion.province]
    ? selectedWeatherRegion.province
    : 'KGS 주요 거점';
  provSel.value = curProv;
  populateDistrictSelect(curProv, selectedWeatherRegion ? selectedWeatherRegion.id : 'kgs_hq');
  renderWeatherFavorites();
}

function populateDistrictSelect(province, selectedId = null) {
  const distSel = document.getElementById('weatherDistrictSelect');
  const list = window.KOREA_WEATHER_REGIONS[province] || [];
  distSel.innerHTML = list.map(d => `<option value="${escapeAttr(d.id)}">${escapeHtml(d.name)}</option>`).join('');
  if (selectedId && list.some(d => d.id === selectedId)) {
    distSel.value = selectedId;
  }
}

function onProvinceChange(province) {
  populateDistrictSelect(province);
  const list = window.KOREA_WEATHER_REGIONS[province] || [];
  if (list.length > 0) {
    selectWeatherRegion(Object.assign({ province }, list[0]));
  }
}

function onDistrictChange(id) {
  selectWeatherRegionById(id);
}

function selectWeatherRegionById(id) {
  const reg = window.findWeatherRegionById(id);
  if (!reg) return;
  selectWeatherRegion(reg);
}

function openWeatherForSite(id) {
  selectWeatherRegionById(id);
  switchTab('weather');
}

function selectWeatherRegion(region) {
  selectedWeatherRegion = region;
  try { localStorage.setItem(STORAGE_KEYS.WEATHER_SEL, JSON.stringify(region)); } catch (e) {}

  // 셀렉터 동기화
  const provSel = document.getElementById('weatherProvinceSelect');
  if (provSel && region.province && window.KOREA_WEATHER_REGIONS[region.province]) {
    provSel.value = region.province;
    populateDistrictSelect(region.province, region.id);
  }
  renderWeatherFavorites();
  fetchAndRenderDetailWeather(region, false);
}

function renderWeatherFavorites() {
  const box = document.getElementById('weatherFavChips');
  if (!box) return;
  const curId = selectedWeatherRegion ? selectedWeatherRegion.id : '';
  const favHtml = weatherFavorites.map(fid => {
    const reg = window.findWeatherRegionById(fid);
    if (!reg) return '';
    return `<button type="button" class="chip ${reg.id === curId ? 'active' : ''}" onclick="selectWeatherRegionById('${escapeAttr(reg.id)}')">${escapeHtml(reg.shortName || reg.name)}</button>`;
  }).join('');
  box.innerHTML = favHtml;

  const favBtn = document.getElementById('btnToggleWeatherFav');
  if (favBtn && selectedWeatherRegion) {
    const isFav = weatherFavorites.includes(selectedWeatherRegion.id);
    favBtn.textContent = isFav ? '★ 즐겨찾기됨' : '☆ 즐겨찾기';
  }
}

function toggleCurrentWeatherFavorite() {
  if (!selectedWeatherRegion || !selectedWeatherRegion.id) return;
  const id = selectedWeatherRegion.id;
  if (!window.findWeatherRegionById(id)) {
    showToast('기본 시·군 목록 지역을 즐겨찾기에 추가할 수 있습니다.');
    return;
  }
  if (weatherFavorites.includes(id)) {
    weatherFavorites = weatherFavorites.filter(x => x !== id);
    showToast('즐겨찾기에서 제거했습니다.');
  } else {
    weatherFavorites.push(id);
    showToast(`${selectedWeatherRegion.shortName || selectedWeatherRegion.name} 지역을 즐겨찾기에 추가했습니다.`);
  }
  try { localStorage.setItem(STORAGE_KEYS.WEATHER_FAVS, JSON.stringify(weatherFavorites)); } catch (e) {}
  renderWeatherFavorites();
}

let geoSearchTimer = null;
function onWeatherRegionSearch(val) {
  const q = (val || '').trim();
  const clearBtn = document.getElementById('weatherSearchClear');
  const drop = document.getElementById('weatherSearchDropdown');
  clearBtn.classList.toggle('show', Boolean(q));

  if (!q) {
    drop.classList.remove('open');
    drop.innerHTML = '';
    return;
  }

  const all = window.getAllWeatherRegionsFlat();
  const matches = all.filter(r => `${r.province} ${r.name} ${r.shortName}`.toLowerCase().includes(q.toLowerCase())).slice(0, 12);

  let html = matches.map(r => `
    <div class="wsd-item" onclick="pickSearchedRegion('${escapeAttr(r.id)}')">
      <span><b>${escapeHtml(r.name)}</b></span>
      <span style="font-size:0.74rem; color:var(--text-muted);">${escapeHtml(r.province)}</span>
    </div>
  `).join('');

  html += `
    <div class="wsd-item" style="background:#f8fbff; color:var(--blue); font-weight:700;" onclick="searchKoreaGeocoding('${escapeAttr(q)}')">
      <span>🔎 "${escapeHtml(q)}" 전국 읍·면·동 실시간 좌표 검색</span>
      <span>검색 ›</span>
    </div>
  `;

  drop.innerHTML = html;
  drop.classList.add('open');
}

function pickSearchedRegion(id) {
  selectWeatherRegionById(id);
  clearWeatherRegionSearch();
}

function clearWeatherRegionSearch() {
  document.getElementById('weatherRegionSearch').value = '';
  document.getElementById('weatherSearchClear').classList.remove('show');
  document.getElementById('weatherSearchDropdown').classList.remove('open');
}

async function searchKoreaGeocoding(query) {
  const drop = document.getElementById('weatherSearchDropdown');
  drop.innerHTML = `<div class="wsd-item" style="color:var(--text-muted);">"${escapeHtml(query)}" 지역 좌표를 조회하고 있습니다...</div>`;
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=ko&format=json&countryCode=KR`;
    const res = await fetch(url);
    const data = await res.json();
    const results = (data && data.results) || [];
    if (results.length === 0) {
      drop.innerHTML = `<div class="wsd-item" style="color:var(--text-muted);">"${escapeHtml(query)}"에 해당하는 지역을 찾지 못했습니다.</div>`;
      return;
    }
    window._geoTempResults = results;
    drop.innerHTML = results.map((r, idx) => `
      <div class="wsd-item" onclick="pickGeoResult(${idx})">
        <span><b>${escapeHtml(r.name)}</b> ${r.admin2 ? '(' + escapeHtml(r.admin2) + ')' : ''}</span>
        <span style="font-size:0.74rem; color:var(--text-muted);">${escapeHtml(r.admin1 || '대한민국')}</span>
      </div>
    `).join('');
  } catch (e) {
    drop.innerHTML = `<div class="wsd-item" style="color:var(--red);">지역 검색 연결에 실패했습니다.</div>`;
  }
}

function pickGeoResult(idx) {
  const r = (window._geoTempResults || [])[idx];
  if (!r) return;
  const fullName = [r.admin1, r.admin2, r.name].filter(Boolean).join(' ');
  selectWeatherRegion({
    id: `geo_${r.latitude.toFixed(3)}_${r.longitude.toFixed(3)}`,
    name: fullName,
    shortName: r.name,
    province: r.admin1 || '검색 지역',
    lat: r.latitude,
    lon: r.longitude
  });
  clearWeatherRegionSearch();
}

function useGeoWeather() {
  if (!navigator.geolocation) return showToast('이 브라우저는 위치 정보를 지원하지 않습니다.');
  showToast('현재 위치 날씨를 조회하는 중...');
  navigator.geolocation.getCurrentPosition(
    pos => {
      selectWeatherRegion({
        id: 'current_geo',
        name: '현재 내 위치',
        shortName: '내 위치',
        province: 'GPS',
        lat: pos.coords.latitude,
        lon: pos.coords.longitude
      });
    },
    () => showToast('위치 권한이 허용되지 않았습니다.'),
    { timeout: 6000 }
  );
}

async function refreshAllWeather(force = false) {
  const hq = window.findWeatherRegionById('kgs_hq');
  const tech = window.findWeatherRegionById('kgs_h2tech');

  await Promise.all([
    fetchOpenMeteo(hq, force).then(d => renderPinnedSiteCard('hq', hq, d)).catch(() => {}),
    fetchOpenMeteo(tech, force).then(d => renderPinnedSiteCard('tech', tech, d)).catch(() => {}),
    fetchAndRenderDetailWeather(selectedWeatherRegion || hq, force)
  ]);
  if (force) showToast('실시간 날씨를 새로고침했습니다.');
}

async function fetchOpenMeteo(loc, force = false) {
  const key = `${loc.lat.toFixed(2)}_${loc.lon.toFixed(2)}`;
  const cached = weatherCacheMemory[key];
  if (!force && cached && Date.now() - cached.savedAt < 10 * 60 * 1000) {
    return cached;
  }

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,weather_code,precipitation_probability` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
    `&timezone=Asia%2FSeoul&forecast_days=5`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather API failed');
  const data = await res.json();
  const packed = { data, savedAt: Date.now() };
  weatherCacheMemory[key] = packed;
  return packed;
}

function renderPinnedSiteCard(prefix, loc, packed) {
  const cur = (packed && packed.data && packed.data.current) || {};
  const daily = (packed && packed.data && packed.data.daily) || {};
  const temp = typeof cur.temperature_2m === 'number' ? Math.round(cur.temperature_2m) : null;
  const feels = typeof cur.apparent_temperature === 'number' ? Math.round(cur.apparent_temperature) : null;
  const rain = daily.precipitation_probability_max ? daily.precipitation_probability_max[0] : null;
  const wInfo = getWmoInfo(cur.weather_code);

  const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  const setHtml = (id, h) => { const el = document.getElementById(id); if (el) el.innerHTML = h; };

  if (prefix === 'hq') {
    setText('hqTemp', temp !== null ? `${temp}°` : '--°');
    setText('hqDesc', wInfo.label);
    setHtml('hqIcon', getWeatherSvg(wInfo.kind, 34));
    setText('hqFeels', feels !== null ? `체감 ${feels}°` : '체감 --°');
    setText('hqRain', rain !== null ? `강수 ${rain}%` : '강수 --%');

    setText('wTabHqTemp', temp !== null ? `${temp}°` : '--°');
    setText('wTabHqDesc', wInfo.label);
    setHtml('wTabHqIcon', getWeatherSvg(wInfo.kind, 32));

    // 헤더 미니 칩 기본 표시 (본사)
    setHtml('headerWeatherIcon', getWeatherSvg(wInfo.kind, 18));
    setText('headerWeatherText', `본사 ${temp !== null ? temp + '°' : '--°'}`);
  } else {
    setText('techTemp', temp !== null ? `${temp}°` : '--°');
    setText('techDesc', wInfo.label);
    setHtml('techIcon', getWeatherSvg(wInfo.kind, 34));
    setText('techFeels', feels !== null ? `체감 ${feels}°` : '체감 --°');
    setText('techRain', rain !== null ? `강수 ${rain}%` : '강수 --%');

    setText('wTabTechTemp', temp !== null ? `${temp}°` : '--°');
    setText('wTabTechDesc', wInfo.label);
    setHtml('wTabTechIcon', getWeatherSvg(wInfo.kind, 32));
  }
}

async function fetchAndRenderDetailWeather(loc, force = false) {
  document.getElementById('wDetailLoc').textContent = loc.name || loc.shortName;
  document.getElementById('wDetailSub').textContent = loc.address || `${loc.province || ''} (위도 ${loc.lat.toFixed(2)}, 경도 ${loc.lon.toFixed(2)})`;
  try {
    const packed = await fetchOpenMeteo(loc, force);
    const data = packed.data;
    const cur = data.current || {};
    const daily = data.daily || {};
    const hourly = data.hourly || {};
    const info = getWmoInfo(cur.weather_code);

    const temp = typeof cur.temperature_2m === 'number' ? Math.round(cur.temperature_2m) : null;
    const feels = typeof cur.apparent_temperature === 'number' ? Math.round(cur.apparent_temperature) : null;
    const humidity = typeof cur.relative_humidity_2m === 'number' ? Math.round(cur.relative_humidity_2m) : null;
    const wind = typeof cur.wind_speed_10m === 'number' ? cur.wind_speed_10m.toFixed(1) : null;
    const rain = daily.precipitation_probability_max ? daily.precipitation_probability_max[0] : null;

    document.getElementById('wDetailTemp').textContent = temp !== null ? `${temp}°C` : '--°C';
    document.getElementById('wDetailDesc').textContent = info.label;
    document.getElementById('wDetailIcon').innerHTML = getWeatherSvg(info.kind, 52);
    document.getElementById('wDetailFeels').textContent = feels !== null ? `${feels}°C` : '-';
    document.getElementById('wDetailRain').textContent = rain !== null ? `${rain}%` : '-';
    document.getElementById('wDetailHumidity').textContent = humidity !== null ? `${humidity}%` : '-';
    document.getElementById('wDetailWind').textContent = wind !== null ? `${wind} km/h` : '-';

    const dt = new Date(packed.savedAt);
    document.getElementById('wDetailUpdatedAt').textContent =
      `기준 ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;

    // 시간별 예보 (현재 시각 이후 12시간)
    const nowHourStr = toYmd(new Date()) + 'T' + String(new Date().getHours()).padStart(2, '0');
    const hTimes = hourly.time || [];
    let startIdx = hTimes.findIndex(t => t >= nowHourStr);
    if (startIdx < 0) startIdx = 0;

    const hHtml = [];
    for (let i = startIdx; i < Math.min(startIdx + 12, hTimes.length); i++) {
      const hh = hTimes[i].slice(11, 13) + '시';
      const hTemp = Math.round(hourly.temperature_2m[i]);
      const hRain = hourly.precipitation_probability ? hourly.precipitation_probability[i] : 0;
      const hInfo = getWmoInfo(hourly.weather_code[i]);
      hHtml.push(`
        <div class="hourly-pill">
          <span style="font-size:0.7rem; color:var(--text-muted); font-weight:700;">${hh}</span>
          ${getWeatherSvg(hInfo.kind, 22)}
          <span style="font-size:0.86rem; font-weight:800; color:var(--navy);">${hTemp}°</span>
          <span style="font-size:0.66rem; color:#2563eb; font-weight:700;">💧${hRain}%</span>
        </div>
      `);
    }
    document.getElementById('wHourlyStrip').innerHTML = hHtml.join('');

    // 5일 주간 예보
    const dTimes = daily.time || [];
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
    document.getElementById('wDailyList').innerHTML = dTimes.slice(0, 5).map((dStr, idx) => {
      const dd = new Date(dStr + 'T00:00:00');
      const label = idx === 0 ? '오늘' : (idx === 1 ? '내일' : `${dStr.slice(5)} (${dayNames[dd.getDay()]})`);
      const dInfo = getWmoInfo(daily.weather_code[idx]);
      const minT = Math.round(daily.temperature_2m_min[idx]);
      const maxT = Math.round(daily.temperature_2m_max[idx]);
      const pMax = daily.precipitation_probability_max ? daily.precipitation_probability_max[idx] : 0;
      return `
        <div class="forecast-row">
          <span style="font-weight:800; min-width:74px; color:var(--navy);">${label}</span>
          <span style="display:inline-flex; align-items:center; gap:0.35rem;">
            ${getWeatherSvg(dInfo.kind, 20)}
            <span>${dInfo.label}</span>
          </span>
          <span style="font-size:0.76rem; color:#2563eb; font-weight:700;">💧${pMax}%</span>
          <span style="font-variant-numeric:tabular-nums; font-weight:800;">
            <span style="color:#2563eb;">${minT}°</span> / <span style="color:#dc2626;">${maxT}°</span>
          </span>
        </div>
      `;
    }).join('');
  } catch (e) {
    document.getElementById('wDetailDesc').textContent = '날씨 연결 지연 (네트워크 확인)';
  }
}

function getWmoInfo(code) {
  const c = Number(code);
  if (c === 0) return { label: '맑음', kind: 'sun' };
  if (c === 1 || c === 2) return { label: '구름 조금', kind: 'partly' };
  if (c === 3) return { label: '흐림', kind: 'cloud' };
  if (c === 45 || c === 48) return { label: '안개', kind: 'fog' };
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return { label: '비', kind: 'rain' };
  if ((c >= 71 && c <= 77) || (c >= 85 && c <= 86)) return { label: '눈', kind: 'snow' };
  if (c >= 95) return { label: '뇌우', kind: 'storm' };
  return { label: '구름', kind: 'partly' };
}

function getWeatherSvg(kind, size = 24) {
  if (kind === 'sun') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="5" fill="#f59e0b"/><g stroke="#f59e0b" stroke-width="2" stroke-linecap="round"><line x1="12" y1="2" x2="12" y2="4.2"/><line x1="12" y1="19.8" x2="12" y2="22"/><line x1="4.22" y1="4.22" x2="5.78" y2="5.78"/><line x1="18.22" y1="18.22" x2="19.78" y2="19.78"/><line x1="2" y1="12" x2="4.2" y2="12"/><line x1="19.8" y1="12" x2="22" y2="12"/><line x1="4.22" y1="19.78" x2="5.78" y2="18.22"/><line x1="18.22" y1="5.78" x2="19.78" y2="4.22"/></g></svg>`;
  }
  if (kind === 'partly') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><circle cx="9.5" cy="9" r="3.8" fill="#f59e0b"/><path d="M8.5 18.5h8.2a3.3 3.3 0 0 0 .5-6.56A4.7 4.7 0 0 0 8.2 10.6a3.5 3.5 0 0 0 .3 7.9Z" fill="#cbd5e1" stroke="#64748b" stroke-width="1"/></svg>`;
  }
  if (kind === 'cloud' || kind === 'fog') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M6.8 18h10.4a3.6 3.6 0 0 0 .6-7.15A5.2 5.2 0 0 0 7.7 9.4 3.8 3.8 0 0 0 6.8 18Z" fill="#cbd5e1" stroke="#64748b" stroke-width="1.2"/></svg>`;
  }
  if (kind === 'rain' || kind === 'storm') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M6.5 14.5h11a3.2 3.2 0 0 0 .5-6.35A4.8 4.8 0 0 0 8.4 7a3.4 3.4 0 0 0-1.9 7.5Z" fill="#94a3b8"/><line x1="8.5" y1="17" x2="7.5" y2="20.5" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/><line x1="12.5" y1="17" x2="11.5" y2="20.5" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/><line x1="16.5" y1="17" x2="15.5" y2="20.5" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/></svg>`;
  }
  if (kind === 'snow') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M6.5 14.5h11a3.2 3.2 0 0 0 .5-6.35A4.8 4.8 0 0 0 8.4 7a3.4 3.4 0 0 0-1.9 7.5Z" fill="#cbd5e1"/><circle cx="9" cy="18.5" r="1.4" fill="#38bdf8"/><circle cx="13" cy="19.5" r="1.4" fill="#38bdf8"/><circle cx="16.5" cy="18" r="1.4" fill="#38bdf8"/></svg>`;
  }
  return getWeatherSvg('partly', size);
}

// ============================================================================
// 10. 설정 / 클라우드 연동 / JSON 백업·복원
// ============================================================================
function openSettingsModal() {
  renderUserAndSyncBadges();
  const desc = document.getElementById('settingsSyncDesc');
  const urlInput = document.getElementById('cloudSyncUrlInput');
  urlInput.value = localStorage.getItem(STORAGE_KEYS.CLOUD_URL) || '';

  if (syncMode === 'server') {
    desc.innerHTML = '🟢 <b>부서 전용 서버(Node.js)</b>에 연결되어 있습니다. 모든 직원의 일정, 내부 메모, 규제특구 수정 내역이 실시간으로 자동 공유됩니다.';
  } else if (syncMode === 'cloud') {
    desc.innerHTML = '☁️ <b>클라우드 DB</b>에 연결되어 있습니다. 정적 웹사이트에서도 팀원 간 일정과 메모가 실시간으로 공유됩니다.';
  } else {
    desc.innerHTML = '📱 현재 <b>기기 단독 모드(정적 호스팅)</b>입니다. 여러 직원이 모바일에서 일정·메모를 실시간 공유하려면 내부 서버(<code>internal_portal/server.js</code>)로 실행하거나, 아래에 Firebase Realtime DB URL을 입력해 주세요.';
  }
  openModal('settingsModal');
}

async function saveCloudSyncUrl() {
  const url = (document.getElementById('cloudSyncUrlInput').value || '').trim().replace(/\/+$/, '');
  if (!url) {
    localStorage.removeItem(STORAGE_KEYS.CLOUD_URL);
    await detectSyncBackend();
    renderUserAndSyncBadges();
    showToast('클라우드 연동 URL을 해제했습니다.');
    return;
  }
  localStorage.setItem(STORAGE_KEYS.CLOUD_URL, url);
  syncMode = 'cloud';
  renderUserAndSyncBadges();
  await refreshSharedData(true);
}

function exportAllInternalBackup() {
  const payload = {
    exportedAt: new Date().toISOString(),
    exportedBy: currentUser ? currentUser.name : '',
    zones: rfzZones,
    events: calEvents,
    memos: caseMemos
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `수소신산업안전부_공유데이터백업_${toYmd(new Date())}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  showToast('부서 공유 데이터 백업(JSON)을 저장했습니다.');
}

function importAllInternalBackup(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const data = JSON.parse(reader.result);
      if (Array.isArray(data.zones)) rfzZones = data.zones;
      if (Array.isArray(data.events)) calEvents = data.events;
      if (data.memos && typeof data.memos === 'object') caseMemos = data.memos;
      await Promise.all([
        persistSharedResource('zones', rfzZones),
        persistSharedResource('events', calEvents),
        persistSharedResource('memos', caseMemos)
      ]);
      renderAllViews();
      showToast('백업 데이터를 성공적으로 불러왔습니다.');
    } catch (err) {
      showToast('올바른 백업 JSON 파일이 아닙니다.');
    }
    e.target.value = '';
  };
  reader.readAsText(file, 'utf-8');
}

// ============================================================================
// 11. 모달 / 유틸리티
// ============================================================================
function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('open');
  document.body.classList.add('modal-open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('open');
  if (!document.querySelector('.modal-backdrop.open')) {
    document.body.classList.remove('modal-open');
  }
}

function closeModalOnBackdrop(e, id) {
  if (e.target.id === id) closeModal(id);
}

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-backdrop.open').forEach(el => el.classList.remove('open'));
    document.body.classList.remove('modal-open');
  }
});

function toYmd(d) {
  const dt = d instanceof Date ? d : new Date(d);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortDateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso).slice(0, 16);
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function readLocalJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/\\/g, '\\\\');
}

function copyToClipboard(text, msg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(msg)).catch(() => fallbackCopy(text, msg));
  } else {
    fallbackCopy(text, msg);
  }
}

function fallbackCopy(text, msg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); showToast(msg); } catch (e) {}
  document.body.removeChild(ta);
}

function downloadCsv(filename, headers, rows) {
  const clean = v => String(v === null || v === undefined ? '' : v).replace(/"/g, '""').replace(/\r?\n/g, ' ');
  let csv = '\uFEFF' + headers.map(h => `"${clean(h)}"`).join(',') + '\n';
  rows.forEach(r => { csv += r.map(v => `"${clean(v)}"`).join(',') + '\n'; });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.remove('show'), 3600);
}
