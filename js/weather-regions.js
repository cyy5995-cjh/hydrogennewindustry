/**
 * 수소신산업안전부 내부 포털 — 전국 상세 지역(시·군·구) 및 KGS 주요 거점 좌표 데이터베이스
 * - KGS 본사 (충북 음성군 맹동면) & 수소안전기술원 (전북 완주군 봉동읍) 고정 핀 제공
 * - 전국 17개 시·도 및 160+ 상세 시·군·구 지원 (Open-Meteo 실시간 날씨 및 예보 연계)
 */
window.KGS_PINNED_WEATHER_SITES = [
  {
    id: 'kgs_hq',
    name: 'KGS 본사',
    shortName: 'KGS 본사',
    subLabel: '충북 음성군 맹동면',
    address: '충북 음성군 맹동면 원중로 1390',
    province: '충청북도',
    district: '음성군 맹동면',
    badge: '본사',
    lat: 36.9068,
    lon: 127.5418
  },
  {
    id: 'kgs_h2tech',
    name: '수소안전기술원',
    shortName: '수소안전기술원',
    subLabel: '전북 완주군 봉동읍',
    address: '전북 완주군 봉동읍 첨단산업6로 23',
    province: '전북특별자치도',
    district: '완주군 봉동읍',
    badge: '기술원',
    lat: 35.9746,
    lon: 127.1458
  }
];

window.KOREA_WEATHER_REGIONS = {
  'KGS 주요 거점': [
    { id: 'kgs_hq', name: 'KGS 본사 (충북 음성군 맹동면)', shortName: '음성 맹동(본사)', lat: 36.9068, lon: 127.5418 },
    { id: 'kgs_h2tech', name: '수소안전기술원 (전북 완주군 봉동읍)', shortName: '완주 봉동(기술원)', lat: 35.9746, lon: 127.1458 },
    { id: 'kgs_h2museum', name: '수소안전뮤지엄 (충북 음성군 맹동면)', shortName: '수소안전뮤지엄', lat: 36.9035, lon: 127.5462 },
    { id: 'kgs_lh2center', name: '액화수소검사지원센터 (충북 음성군 금왕읍)', shortName: '액화수소센터(음성)', lat: 36.9922, lon: 127.5903 },
    { id: 'kgs_energy', name: '에너지안전실증연구센터 (강원 영월군)', shortName: '에안센터(영월)', lat: 37.1636, lon: 128.4316 }
  ],
  '서울특별시': [
    { id: 'seoul_jung', name: '서울 중구 (시청)', shortName: '서울 중구', lat: 37.5641, lon: 126.9979 },
    { id: 'seoul_gangnam', name: '서울 강남구', shortName: '서울 강남', lat: 37.5172, lon: 127.0473 },
    { id: 'seoul_seocho', name: '서울 서초구', shortName: '서울 서초', lat: 37.4837, lon: 127.0324 },
    { id: 'seoul_songpa', name: '서울 송파구', shortName: '서울 송파', lat: 37.5145, lon: 127.1059 },
    { id: 'seoul_gangseo', name: '서울 강서구 (마곡)', shortName: '서울 강서', lat: 37.5509, lon: 126.8495 },
    { id: 'seoul_yeongdeungpo', name: '서울 영등포구 (여의도)', shortName: '서울 영등포', lat: 37.5264, lon: 126.8962 },
    { id: 'seoul_mapo', name: '서울 마포구', shortName: '서울 마포', lat: 37.5663, lon: 126.9016 },
    { id: 'seoul_jongno', name: '서울 종로구', shortName: '서울 종로', lat: 37.5730, lon: 126.9794 },
    { id: 'seoul_yongsan', name: '서울 용산구', shortName: '서울 용산', lat: 37.5326, lon: 126.9905 },
    { id: 'seoul_nowon', name: '서울 노원구', shortName: '서울 노원', lat: 37.6542, lon: 127.0568 }
  ],
  '세종특별자치시': [
    { id: 'sejong_eojin', name: '세종 어진동 (정부세종청사)', shortName: '세종 청사', lat: 36.5041, lon: 127.2654 },
    { id: 'sejong_jochiwon', name: '세종 조치원읍', shortName: '세종 조치원', lat: 36.6015, lon: 127.2981 },
    { id: 'sejong_boram', name: '세종 보람동 (시청)', shortName: '세종 보람', lat: 36.4801, lon: 127.2890 }
  ],
  '경기도': [
    { id: 'gg_suwon', name: '경기 수원시', shortName: '수원시', lat: 37.2636, lon: 127.0286 },
    { id: 'gg_yongin', name: '경기 용인시', shortName: '용인시', lat: 37.2411, lon: 127.1776 },
    { id: 'gg_seongnam', name: '경기 성남시', shortName: '성남시', lat: 37.4200, lon: 127.1267 },
    { id: 'gg_goyang', name: '경기 고양시', shortName: '고양시', lat: 37.6584, lon: 126.8320 },
    { id: 'gg_hwaseong', name: '경기 화성시', shortName: '화성시', lat: 37.1995, lon: 126.8312 },
    { id: 'gg_pyeongtaek', name: '경기 평택시', shortName: '평택시', lat: 36.9921, lon: 127.1129 },
    { id: 'gg_ansan', name: '경기 안산시', shortName: '안산시', lat: 37.3219, lon: 126.8309 },
    { id: 'gg_siheung', name: '경기 시흥시', shortName: '시흥시', lat: 37.3800, lon: 126.8029 },
    { id: 'gg_anyang', name: '경기 안양시', shortName: '안양시', lat: 37.3943, lon: 126.9568 },
    { id: 'gg_bucheon', name: '경기 부천시', shortName: '부천시', lat: 37.5034, lon: 126.7660 },
    { id: 'gg_paju', name: '경기 파주시', shortName: '파주시', lat: 37.7599, lon: 126.7802 },
    { id: 'gg_gimpo', name: '경기 김포시', shortName: '김포시', lat: 37.6152, lon: 126.7156 },
    { id: 'gg_uijeongbu', name: '경기 의정부시', shortName: '의정부시', lat: 37.7381, lon: 127.0337 },
    { id: 'gg_namyangju', name: '경기 남양주시', shortName: '남양주시', lat: 37.6360, lon: 127.2165 },
    { id: 'gg_hanam', name: '경기 하남시', shortName: '하남시', lat: 37.5393, lon: 127.2149 },
    { id: 'gg_gwangju', name: '경기 광주시', shortName: '경기 광주시', lat: 37.4292, lon: 127.2551 },
    { id: 'gg_icheon', name: '경기 이천시', shortName: '이천시', lat: 37.2720, lon: 127.4350 },
    { id: 'gg_anseong', name: '경기 안성시', shortName: '안성시', lat: 37.0079, lon: 127.2797 },
    { id: 'gg_osan', name: '경기 오산시', shortName: '오산시', lat: 37.1498, lon: 127.0772 },
    { id: 'gg_gunpo', name: '경기 군포시', shortName: '군포시', lat: 37.3617, lon: 126.9352 },
    { id: 'gg_uiwang', name: '경기 의왕시', shortName: '의왕시', lat: 37.3449, lon: 126.9683 },
    { id: 'gg_gwacheon', name: '경기 과천시', shortName: '과천시', lat: 37.4292, lon: 126.9876 },
    { id: 'gg_gwangmyeong', name: '경기 광명시', shortName: '광명시', lat: 37.4786, lon: 126.8644 },
    { id: 'gg_yeoju', name: '경기 여주시', shortName: '여주시', lat: 37.2983, lon: 127.6373 },
    { id: 'gg_pocheon', name: '경기 포천시', shortName: '포천시', lat: 37.8949, lon: 127.2003 },
    { id: 'gg_yangju', name: '경기 양주시', shortName: '양주시', lat: 37.7853, lon: 127.0458 },
    { id: 'gg_yangpyeong', name: '경기 양평군', shortName: '양평군', lat: 37.4917, lon: 127.4876 },
    { id: 'gg_gapyeong', name: '경기 가평군', shortName: '가평군', lat: 37.8315, lon: 127.5095 },
    { id: 'gg_yeoncheon', name: '경기 연천군', shortName: '연천군', lat: 38.0965, lon: 127.0749 }
  ],
  '인천광역시': [
    { id: 'ic_namdong', name: '인천 남동구 (시청)', shortName: '인천 남동', lat: 37.4474, lon: 126.7315 },
    { id: 'ic_seo', name: '인천 서구 (청라·원창)', shortName: '인천 서구', lat: 37.5455, lon: 126.6760 },
    { id: 'ic_yeonsu', name: '인천 연수구 (송도)', shortName: '인천 송도', lat: 37.4102, lon: 126.6783 },
    { id: 'ic_jung', name: '인천 중구 (영종·항만)', shortName: '인천 영종', lat: 37.4738, lon: 126.6216 },
    { id: 'ic_bupyeong', name: '인천 부평구', shortName: '인천 부평', lat: 37.5074, lon: 126.7218 },
    { id: 'ic_ganghwa', name: '인천 강화군', shortName: '인천 강화', lat: 37.7465, lon: 126.4881 }
  ],
  '충청북도': [
    { id: 'cb_eumseong_md', name: '충북 음성군 맹동면 (KGS 본사)', shortName: '음성 맹동', lat: 36.9068, lon: 127.5418 },
    { id: 'cb_eumseong', name: '충북 음성군 (음성읍)', shortName: '음성군', lat: 36.9403, lon: 127.6905 },
    { id: 'cb_cheongju', name: '충북 청주시', shortName: '청주시', lat: 36.6424, lon: 127.4890 },
    { id: 'cb_chungju', name: '충북 충주시', shortName: '충주시', lat: 36.9910, lon: 127.9259 },
    { id: 'cb_jecheon', name: '충북 제천시', shortName: '제천시', lat: 37.1326, lon: 128.1910 },
    { id: 'cb_jincheon', name: '충북 진천군', shortName: '진천군', lat: 36.8553, lon: 127.4355 },
    { id: 'cb_jeungpyeong', name: '충북 증평군', shortName: '증평군', lat: 36.7853, lon: 127.5815 },
    { id: 'cb_goesan', name: '충북 괴산군', shortName: '괴산군', lat: 36.8153, lon: 127.7866 },
    { id: 'cb_boeun', name: '충북 보은군', shortName: '보은군', lat: 36.4893, lon: 127.7295 },
    { id: 'cb_okcheon', name: '충북 옥천군', shortName: '옥천군', lat: 36.3063, lon: 127.5713 },
    { id: 'cb_yeongdong', name: '충북 영동군', shortName: '영동군', lat: 36.1750, lon: 127.7834 },
    { id: 'cb_danyang', name: '충북 단양군', shortName: '단양군', lat: 36.9846, lon: 128.3655 }
  ],
  '충청남도': [
    { id: 'cn_cheonan', name: '충남 천안시', shortName: '천안시', lat: 36.8151, lon: 127.1139 },
    { id: 'cn_asan', name: '충남 아산시', shortName: '아산시', lat: 36.7898, lon: 127.0018 },
    { id: 'cn_seosan', name: '충남 서산시 (대산)', shortName: '서산시', lat: 36.7845, lon: 126.4503 },
    { id: 'cn_dangjin', name: '충남 당진시', shortName: '당진시', lat: 36.8898, lon: 126.6459 },
    { id: 'cn_boryeong', name: '충남 보령시', shortName: '보령시', lat: 36.3335, lon: 126.6129 },
    { id: 'cn_hongseong', name: '충남 홍성군 (내포)', shortName: '홍성군', lat: 36.6013, lon: 126.6608 },
    { id: 'cn_gongju', name: '충남 공주시', shortName: '공주시', lat: 36.4465, lon: 127.1190 },
    { id: 'cn_nonsan', name: '충남 논산시', shortName: '논산시', lat: 36.1872, lon: 127.0987 },
    { id: 'cn_gyeryong', name: '충남 계룡시', shortName: '계룡시', lat: 36.2745, lon: 127.2486 },
    { id: 'cn_taean', name: '충남 태안군', shortName: '태안군', lat: 36.7456, lon: 126.2981 },
    { id: 'cn_yesan', name: '충남 예산군', shortName: '예산군', lat: 36.6824, lon: 126.8482 },
    { id: 'cn_buyeo', name: '충남 부여군', shortName: '부여군', lat: 36.2757, lon: 126.9098 },
    { id: 'cn_seocheon', name: '충남 서천군', shortName: '서천군', lat: 36.0803, lon: 126.6914 },
    { id: 'cn_cheongyang', name: '충남 청양군', shortName: '청양군', lat: 36.4591, lon: 126.8022 },
    { id: 'cn_geumsan', name: '충남 금산군', shortName: '금산군', lat: 36.1088, lon: 127.4883 }
  ],
  '대전광역시': [
    { id: 'dj_seo', name: '대전 서구 (둔산)', shortName: '대전 서구', lat: 36.3554, lon: 127.3838 },
    { id: 'dj_yuseong', name: '대전 유성구 (대덕특구)', shortName: '대전 유성', lat: 36.3622, lon: 127.3561 },
    { id: 'dj_jung', name: '대전 중구', shortName: '대전 중구', lat: 36.3256, lon: 127.4213 },
    { id: 'dj_dong', name: '대전 동구', shortName: '대전 동구', lat: 36.3120, lon: 127.4549 },
    { id: 'dj_daedeok', name: '대전 대덕구', shortName: '대전 대덕', lat: 36.3466, lon: 127.4157 }
  ],
  '전북특별자치도': [
    { id: 'jb_wanju_bd', name: '전북 완주군 봉동읍 (수소안전기술원)', shortName: '완주 봉동', lat: 35.9746, lon: 127.1458 },
    { id: 'jb_wanju', name: '전북 완주군 (용진읍)', shortName: '완주군', lat: 35.9047, lon: 127.1621 },
    { id: 'jb_jeonju', name: '전북 전주시', shortName: '전주시', lat: 35.8242, lon: 127.1480 },
    { id: 'jb_gunsan', name: '전북 군산시 (새만금)', shortName: '군산시', lat: 35.9676, lon: 126.7368 },
    { id: 'jb_iksan', name: '전북 익산시', shortName: '익산시', lat: 35.9483, lon: 126.9576 },
    { id: 'jb_buan', name: '전북 부안군 (신재생단지)', shortName: '부안군', lat: 35.7316, lon: 126.7330 },
    { id: 'jb_jeongeup', name: '전북 정읍시', shortName: '정읍시', lat: 35.5699, lon: 126.8559 },
    { id: 'jb_namwon', name: '전북 남원시', shortName: '남원시', lat: 35.4164, lon: 127.3904 },
    { id: 'jb_gimje', name: '전북 김제시', shortName: '김제시', lat: 35.8036, lon: 126.8809 },
    { id: 'jb_gochang', name: '전북 고창군', shortName: '고창군', lat: 35.4358, lon: 126.7019 },
    { id: 'jb_imsil', name: '전북 임실군', shortName: '임실군', lat: 35.6178, lon: 127.2891 },
    { id: 'jb_jinan', name: '전북 진안군', shortName: '진안군', lat: 35.7917, lon: 127.4249 },
    { id: 'jb_muju', name: '전북 무주군', shortName: '무주군', lat: 36.0068, lon: 127.6608 },
    { id: 'jb_jangsu', name: '전북 장수군', shortName: '장수군', lat: 35.6473, lon: 127.5214 },
    { id: 'jb_sunchang', name: '전북 순창군', shortName: '순창군', lat: 35.3745, lon: 127.1375 }
  ],
  '광주광역시': [
    { id: 'gj_seo', name: '광주 서구 (상무)', shortName: '광주 서구', lat: 35.1520, lon: 126.8895 },
    { id: 'gj_gwangsan', name: '광주 광산구 (평동산단)', shortName: '광주 광산', lat: 35.1397, lon: 126.7937 },
    { id: 'gj_buk', name: '광주 북구 (첨단)', shortName: '광주 북구', lat: 35.1742, lon: 126.9120 },
    { id: 'gj_nam', name: '광주 남구', shortName: '광주 남구', lat: 35.1329, lon: 126.9025 },
    { id: 'gj_dong', name: '광주 동구', shortName: '광주 동구', lat: 35.1461, lon: 126.9231 }
  ],
  '전라남도': [
    { id: 'jn_yeosu', name: '전남 여수시 (여수산단)', shortName: '여수시', lat: 34.7604, lon: 127.6622 },
    { id: 'jn_gwangyang', name: '전남 광양시', shortName: '광양시', lat: 34.9407, lon: 127.6959 },
    { id: 'jn_suncheon', name: '전남 순천시', shortName: '순천시', lat: 34.9507, lon: 127.4872 },
    { id: 'jn_naju', name: '전남 나주시 (혁신도시)', shortName: '나주시', lat: 35.0158, lon: 126.7108 },
    { id: 'jn_mokpo', name: '전남 목포시', shortName: '목포시', lat: 34.8118, lon: 126.3922 },
    { id: 'jn_yeongam', name: '전남 영암군 (대불산단)', shortName: '영암군', lat: 34.8001, lon: 126.6968 },
    { id: 'jn_muan', name: '전남 무안군 (남악)', shortName: '무안군', lat: 34.9904, lon: 126.4817 },
    { id: 'jn_yeonggwang', name: '전남 영광군', shortName: '영광군', lat: 35.2772, lon: 126.5120 },
    { id: 'jn_haenam', name: '전남 해남군', shortName: '해남군', lat: 34.5735, lon: 126.5993 },
    { id: 'jn_goheung', name: '전남 고흥군', shortName: '고흥군', lat: 34.6047, lon: 127.2755 },
    { id: 'jn_wando', name: '전남 완도군', shortName: '완도군', lat: 34.3111, lon: 126.7550 },
    { id: 'jn_sinan', name: '전남 신안군', shortName: '신안군', lat: 34.8336, lon: 126.3513 },
    { id: 'jn_damyang', name: '전남 담양군', shortName: '담양군', lat: 35.3211, lon: 126.9882 },
    { id: 'jn_hwasun', name: '전남 화순군', shortName: '화순군', lat: 35.0645, lon: 126.9866 },
    { id: 'jn_jangseong', name: '전남 장성군', shortName: '장성군', lat: 35.3019, lon: 126.7847 }
  ],
  '강원특별자치도': [
    { id: 'gw_gangneung', name: '강원 강릉시', shortName: '강릉시', lat: 37.7519, lon: 128.8761 },
    { id: 'gw_donghae', name: '강원 동해시 (북평·그린수소)', shortName: '동해시', lat: 37.5247, lon: 129.1143 },
    { id: 'gw_samcheok', name: '강원 삼척시', shortName: '삼척시', lat: 37.4499, lon: 129.1653 },
    { id: 'gw_taebaek', name: '강원 태백시 (바이오매스 특구)', shortName: '태백시', lat: 37.1641, lon: 128.9856 },
    { id: 'gw_pyeongchang', name: '강원 평창군', shortName: '평창군', lat: 37.3705, lon: 128.3900 },
    { id: 'gw_chuncheon', name: '강원 춘천시', shortName: '춘천시', lat: 37.8813, lon: 127.7298 },
    { id: 'gw_wonju', name: '강원 원주시', shortName: '원주시', lat: 37.3422, lon: 127.9202 },
    { id: 'gw_sokcho', name: '강원 속초시', shortName: '속초시', lat: 38.2070, lon: 128.5918 },
    { id: 'gw_yeongwol', name: '강원 영월군 (에안센터)', shortName: '영월군', lat: 37.1837, lon: 128.4617 },
    { id: 'gw_hongcheon', name: '강원 홍천군', shortName: '홍천군', lat: 37.6970, lon: 127.8887 },
    { id: 'gw_hoengseong', name: '강원 횡성군', shortName: '횡성군', lat: 37.4918, lon: 127.9850 },
    { id: 'gw_jeongseon', name: '강원 정선군', shortName: '정선군', lat: 37.3807, lon: 128.6608 },
    { id: 'gw_cheorwon', name: '강원 철원군', shortName: '철원군', lat: 38.1466, lon: 127.3133 },
    { id: 'gw_inje', name: '강원 인제군', shortName: '인제군', lat: 38.0697, lon: 128.1704 },
    { id: 'gw_yangyang', name: '강원 양양군', shortName: '양양군', lat: 38.0754, lon: 128.6189 }
  ],
  '울산광역시': [
    { id: 'us_nam', name: '울산 남구 (미포·테크노산단)', shortName: '울산 남구', lat: 35.5438, lon: 129.3300 },
    { id: 'us_dong', name: '울산 동구 (울산항·조선)', shortName: '울산 동구', lat: 35.5048, lon: 129.4165 },
    { id: 'us_buk', name: '울산 북구', shortName: '울산 북구', lat: 35.5826, lon: 129.3613 },
    { id: 'us_jung', name: '울산 중구 (혁신도시)', shortName: '울산 중구', lat: 35.5695, lon: 129.3327 },
    { id: 'us_ulju', name: '울산 울주군 (온산산단)', shortName: '울산 울주', lat: 35.5222, lon: 129.2426 }
  ],
  '부산광역시': [
    { id: 'bs_gangseo', name: '부산 강서구 (부산신항·미음)', shortName: '부산 강서', lat: 35.2122, lon: 128.9806 },
    { id: 'bs_yeongdo', name: '부산 영도구 (해양·조선)', shortName: '부산 영도', lat: 35.0912, lon: 129.0679 },
    { id: 'bs_nam', name: '부산 남구 (북항·용호)', shortName: '부산 남구', lat: 35.1366, lon: 129.0844 },
    { id: 'bs_saha', name: '부산 사하구', shortName: '부산 사하', lat: 35.1045, lon: 128.9748 },
    { id: 'bs_sasang', name: '부산 사상구', shortName: '부산 사상', lat: 35.1526, lon: 128.9912 },
    { id: 'bs_haeundae', name: '부산 해운대구', shortName: '부산 해운대', lat: 35.1631, lon: 129.1636 },
    { id: 'bs_yeonje', name: '부산 연제구 (시청)', shortName: '부산 연제', lat: 35.1763, lon: 129.0798 },
    { id: 'bs_gijang', name: '부산 기장군', shortName: '부산 기장', lat: 35.2446, lon: 129.2223 }
  ],
  '경상남도': [
    { id: 'gn_changwon', name: '경남 창원시 (성산·의창·진해)', shortName: '창원시', lat: 35.2280, lon: 128.6811 },
    { id: 'gn_gimhae', name: '경남 김해시 (주촌 극저온센터)', shortName: '김해시', lat: 35.2285, lon: 128.8894 },
    { id: 'gn_haman', name: '경남 함안군 (하이브리드 특구)', shortName: '함안군', lat: 35.2725, lon: 128.4065 },
    { id: 'gn_jinju', name: '경남 진주시 (혁신도시)', shortName: '진주시', lat: 35.1800, lon: 128.1076 },
    { id: 'gn_geoje', name: '경남 거제시', shortName: '거제시', lat: 34.8806, lon: 128.6211 },
    { id: 'gn_yangsan', name: '경남 양산시', shortName: '양산시', lat: 35.3350, lon: 129.0372 },
    { id: 'gn_sacheon', name: '경남 사천시', shortName: '사천시', lat: 35.0038, lon: 128.0642 },
    { id: 'gn_tongyeong', name: '경남 통영시', shortName: '통영시', lat: 34.8544, lon: 128.4332 },
    { id: 'gn_miryang', name: '경남 밀양시', shortName: '밀양시', lat: 35.5038, lon: 128.7467 },
    { id: 'gn_goseong', name: '경남 고성군', shortName: '경남 고성', lat: 34.9732, lon: 128.3223 },
    { id: 'gn_hadong', name: '경남 하동군', shortName: '하동군', lat: 35.0673, lon: 127.7513 },
    { id: 'gn_changnyeong', name: '경남 창녕군', shortName: '창녕군', lat: 35.5446, lon: 128.4922 },
    { id: 'gn_geochang', name: '경남 거창군', shortName: '거창군', lat: 35.6867, lon: 127.9095 },
    { id: 'gn_namhae', name: '경남 남해군', shortName: '남해군', lat: 34.8377, lon: 127.8924 }
  ],
  '대구광역시': [
    { id: 'dg_jung', name: '대구 중구', shortName: '대구 중구', lat: 35.8693, lon: 128.6062 },
    { id: 'dg_dalseong', name: '대구 달성군 (테크노폴리스·KIAPI)', shortName: '대구 달성', lat: 35.7747, lon: 128.4314 },
    { id: 'dg_suseong', name: '대구 수성구', shortName: '대구 수성', lat: 35.8582, lon: 128.6306 },
    { id: 'dg_dong', name: '대구 동구 (혁신도시)', shortName: '대구 동구', lat: 35.8868, lon: 128.6355 },
    { id: 'dg_buk', name: '대구 북구', shortName: '대구 북구', lat: 35.8858, lon: 128.5829 },
    { id: 'dg_dalseo', name: '대구 달서구', shortName: '대구 달서', lat: 35.8299, lon: 128.5327 }
  ],
  '경상북도': [
    { id: 'gb_pohang', name: '경북 포항시 (블루밸리·연료전지)', shortName: '포항시', lat: 36.0190, lon: 129.3435 },
    { id: 'gb_gumi', name: '경북 구미시', shortName: '구미시', lat: 36.1195, lon: 128.3446 },
    { id: 'gb_gyeongju', name: '경북 경주시', shortName: '경주시', lat: 35.8562, lon: 129.2247 },
    { id: 'gb_uljin', name: '경북 울진군 (원자력수소산단)', shortName: '울진군', lat: 36.9931, lon: 129.4005 },
    { id: 'gb_andong', name: '경북 안동시', shortName: '안동시', lat: 36.5684, lon: 128.7294 },
    { id: 'gb_gimcheon', name: '경북 김천시 (혁신도시)', shortName: '김천시', lat: 36.1398, lon: 128.1136 },
    { id: 'gb_gyeongsan', name: '경북 경산시', shortName: '경산시', lat: 35.8251, lon: 128.7415 },
    { id: 'gb_yeongcheon', name: '경북 영천시', shortName: '영천시', lat: 35.9733, lon: 128.9386 },
    { id: 'gb_sangju', name: '경북 상주시', shortName: '상주시', lat: 36.4109, lon: 128.1591 },
    { id: 'gb_mungyeong', name: '경북 문경시', shortName: '문경시', lat: 36.5865, lon: 128.1868 },
    { id: 'gb_yeongju', name: '경북 영주시', shortName: '영주시', lat: 36.8057, lon: 128.6240 },
    { id: 'gb_chilgok', name: '경북 칠곡군', shortName: '칠곡군', lat: 35.9955, lon: 128.4017 },
    { id: 'gb_yecheon', name: '경북 예천군 (도청신도시)', shortName: '예천군', lat: 36.6577, lon: 128.4529 },
    { id: 'gb_yeongdeok', name: '경북 영덕군', shortName: '영덕군', lat: 36.4151, lon: 129.3653 }
  ],
  '제주특별자치도': [
    { id: 'jj_jeju', name: '제주 제주시 (행원·그린수소)', shortName: '제주시', lat: 33.4996, lon: 126.5312 },
    { id: 'jj_gujwa', name: '제주 구좌읍 (행원 수전해단지)', shortName: '제주 구좌', lat: 33.5535, lon: 126.8080 },
    { id: 'jj_seogwipo', name: '제주 서귀포시', shortName: '서귀포시', lat: 33.2541, lon: 126.5601 }
  ]
};

window.findWeatherRegionById = function findWeatherRegionById(id) {
  if (!id) return null;
  for (const site of window.KGS_PINNED_WEATHER_SITES) {
    if (site.id === id) return site;
  }
  for (const [province, list] of Object.entries(window.KOREA_WEATHER_REGIONS)) {
    const found = list.find(item => item.id === id);
    if (found) return Object.assign({ province }, found);
  }
  return null;
};

window.getAllWeatherRegionsFlat = function getAllWeatherRegionsFlat() {
  const result = [];
  const seen = new Set();
  for (const [province, list] of Object.entries(window.KOREA_WEATHER_REGIONS)) {
    for (const item of list) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      result.push(Object.assign({ province }, item));
    }
  }
  return result;
};
