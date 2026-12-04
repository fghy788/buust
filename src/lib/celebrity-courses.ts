import type { Itinerary, Place } from './types';

// Adapted from the supplied wireframe's artist records. Editorial routes and
// estimated times are Buust suggestions; source links distinguish filming,
// performance, campaign locations and fan-created themes.

export type CelebrityDetail = {
  artist: string;
  kind: string;
  description: string;
  credit: string;
  url: string;
  sources: { label: string; url: string }[];
  stopDetails: { id: string; photo: string; label: string; tip: string }[];
};

export const celebrityPlaces: Place[] = [
  {
    "id": "dadaepo",
    "name": "다대포해수욕장",
    "district": "사하구",
    "category": "바다",
    "description": "물이 빠진 모래사장에는 하늘빛이 한 겹 더 비쳐요. 해 질 무렵에는 수평선을 낮게 두고 노을을 넓게 담아보세요.",
    "image": "/assets/landmarks/dadaepo.webp",
    "photo": "/assets/photos/places/dadaepo.jpg",
    "x": 75,
    "y": 500,
    "nation": "🇰🇷",
    "tags": [
      "수평선 위로 지는 해",
      "젖은 모래에 비친 하늘"
    ]
  },
  {
    "id": "bupyeong",
    "name": "부평깡통시장",
    "district": "중구",
    "category": "문화",
    "description": "부평깡통시장에서는 먹거리 가판 너머로 조리하는 모습이 보여요. 주문한 음식을 받은 자리에서 가판을 배경으로 한 장 남겨보세요.",
    "image": "/assets/landmarks/bupyeong.webp",
    "photo": "/assets/photos/places/bupyeong.jpg",
    "x": 180,
    "y": 405,
    "nation": "🇰🇷",
    "tags": [
      "음식이 익어가는 가판",
      "시장 간판 아래 오늘의 간식"
    ]
  },
  {
    "id": "station",
    "name": "부산역",
    "district": "동구",
    "category": "문화",
    "description": "역 앞 광장에서 한 걸음 물러서면 곡선을 그리는 유리 외벽이 한눈에 들어와요. 부산에 도착한 첫 장을 여기서 남겨보세요.",
    "image": "/assets/landmarks/station.webp",
    "photo": "/assets/photos/places/station.jpg",
    "x": 260,
    "y": 355,
    "nation": "🇰🇷",
    "tags": [
      "광장에서 본 역 정면",
      "곡선을 그리는 유리 외벽"
    ]
  },
  {
    "id": "sujeonghouse",
    "name": "문화공감 수정",
    "district": "동구",
    "category": "문화",
    "description": "2층 목조 가옥의 대문과 나무 창틀이 아이유 〈밤편지〉의 기분을 떠올리게 해요.",
    "image": "/assets/landmarks/sujeonghouse.webp",
    "photo": "/assets/photos/places/sujeonghouse.webp",
    "x": 260,
    "y": 315,
    "nation": "🇰🇷",
    "tags": [
      "대문 위의 처마선",
      "외벽의 나무 창틀"
    ]
  },
  {
    "id": "oldsongjeong",
    "name": "옛 송정역",
    "district": "해운대구",
    "category": "문화",
    "description": "국가등록문화유산인 옛 철도역이에요. 정면에서 오래된 역 이름과 지붕의 삼각형 윤곽을 찾아보세요.",
    "image": "/assets/landmarks/oldsongjeong.webp",
    "photo": "/assets/photos/places/oldsongjeong.webp",
    "x": 510,
    "y": 200,
    "nation": "🇰🇷",
    "tags": [
      "역 입구 정면",
      "박공지붕과 역명판"
    ]
  },
  {
    "id": "dalmaji",
    "name": "달맞이길",
    "district": "해운대구",
    "category": "문화",
    "description": "정은지의 뮤직비디오를 찍은 바닷가 언덕길이에요. 해월정 주변 산책로에서 소나무 사이로 바다를 찾아보세요.",
    "image": "/assets/landmarks/dalmaji.webp",
    "photo": "/assets/photos/places/dalmaji.webp",
    "x": 490,
    "y": 250,
    "nation": "🇰🇷",
    "tags": [
      "달맞이길의 나무 그늘",
      "해월정 주변의 해안 풍경"
    ]
  },
  {
    "id": "gijangmarket",
    "name": "기장시장",
    "district": "기장군",
    "category": "문화",
    "description": "기장시장에서는 게를 파는 가게들이 눈에 띄어요. 집게발을 가까이 찍은 뒤 한 발 물러서서 시장 골목도 담아보세요.",
    "image": "/assets/landmarks/gijangmarket.webp",
    "photo": "/assets/photos/places/gijangmarket.jpg",
    "x": 485,
    "y": 100,
    "nation": "🇰🇷",
    "tags": [
      "게 집게발 클로즈업",
      "수산물 가게가 늘어선 골목"
    ]
  },
  {
    "id": "asiad",
    "name": "부산아시아드주경기장",
    "district": "연제구",
    "category": "문화",
    "description": "경기장 바깥에서는 지붕의 큰 곡선이 눈에 들어와요. 경기 관람일에는 관중석에서 지붕과 그라운드가 함께 보이는 구도도 찾아보세요.",
    "image": "/assets/landmarks/asiad.webp",
    "photo": "/assets/photos/places/asiad.jpg",
    "x": 275,
    "y": 220,
    "nation": "🇰🇷",
    "tags": [
      "밖에서 본 경기장 지붕",
      "관중석에서 본 그라운드"
    ]
  },
  {
    "id": "citizens",
    "name": "부산시민공원",
    "district": "부산진구",
    "category": "문화",
    "description": "부산시민공원에서는 산책로의 나무가 사진 가장자리를 자연스럽게 채워줘요. 낮은 지붕이 보이는 곳에서 숲과 건물을 함께 담아보세요.",
    "image": "/assets/landmarks/citizens.webp",
    "photo": "/assets/photos/places/citizens.jpg",
    "x": 270,
    "y": 270,
    "nation": "🇰🇷",
    "tags": [
      "나무 사이로 보이는 낮은 지붕",
      "가로수가 이어지는 산책길"
    ]
  }
];

export const celebrityCourses: Itinerary[] = [
  {
    "id": "newjeanscode",
    "title": "뉴진스 코드, 시장에서 바다까지",
    "subtitle": "사하구 → 중구 → 수영구 · 도시철도 + 도보",
    "author": "Buust",
    "avatar": "B",
    "nation": "🇰🇷",
    "duration": "예상 4시간 30분",
    "review": "",
    "stops": [
      {
        "id": "newjeanscode-1",
        "placeId": "dadaepo",
        "name": "다대포해수욕장",
        "minutes": 45,
        "note": "프로그램 촬영지 · 꿈의 낙조분수",
        "productIds": []
      },
      {
        "id": "newjeanscode-2",
        "placeId": "bupyeong",
        "name": "부평깡통시장",
        "minutes": 60,
        "note": "프로그램 촬영지 · 시장 탐방",
        "productIds": []
      },
      {
        "id": "newjeanscode-3",
        "placeId": "gwangalli",
        "name": "광안리해수욕장",
        "minutes": 45,
        "note": "공식 포스터 촬영 비하인드 · 해변",
        "productIds": []
      }
    ],
    "tags": [
      "NewJeans",
      "프로그램 촬영지",
      "사하구 → 중구 → 수영구"
    ],
    "source": "course",
    "image": "/assets/photos/artists/newjeanscode.webp"
  },
  {
    "id": "iu-night",
    "title": "아이유의 〈밤편지〉, 수정동의 창가",
    "subtitle": "동구 · 부산역에서 수정동까지 · 도시철도 + 도보",
    "author": "Buust",
    "avatar": "B",
    "nation": "🇰🇷",
    "duration": "예상 2시간",
    "review": "",
    "stops": [
      {
        "id": "iu-night-1",
        "placeId": "station",
        "name": "부산역",
        "minutes": 30,
        "note": "여행 출발점",
        "productIds": []
      },
      {
        "id": "iu-night-2",
        "placeId": "sujeonghouse",
        "name": "문화공감 수정",
        "minutes": 60,
        "note": "〈밤편지〉 MV 촬영지",
        "productIds": []
      }
    ],
    "tags": [
      "아이유",
      "MV 촬영지",
      "동구"
    ],
    "source": "course",
    "image": "/assets/photos/artists/iuthroughnight.webp"
  },
  {
    "id": "jk",
    "title": "정국 팬의 감천 산책",
    "subtitle": "사하구 · 도보",
    "author": "Buust",
    "avatar": "B",
    "nation": "🇰🇷",
    "duration": "예상 1시간 30분",
    "review": "",
    "stops": [
      {
        "id": "jk-1",
        "placeId": "gamcheon",
        "name": "지민·정국 벽화",
        "minutes": 45,
        "note": "팬 포토스팟",
        "productIds": []
      },
      {
        "id": "jk-2",
        "placeId": "gamcheon",
        "name": "하늘마루 전망대",
        "minutes": 30,
        "note": "마을 전망",
        "productIds": []
      }
    ],
    "tags": [
      "정국",
      "팬 테마",
      "사하구"
    ],
    "source": "course",
    "image": "/assets/photos/places/gamcheon.jpg"
  },
  {
    "id": "skz-travellog",
    "title": "스트레이 키즈의 〈비행記 in 부산〉",
    "subtitle": "송도 → 부평동 → 감천 · 버스 + 도보",
    "author": "Buust",
    "avatar": "B",
    "nation": "🇰🇷",
    "duration": "예상 4시간",
    "review": "",
    "stops": [
      {
        "id": "skz-travellog-1",
        "placeId": "songdo",
        "name": "송도해수욕장",
        "minutes": 50,
        "note": "SKZ CODE 부산 여행 촬영지",
        "productIds": []
      },
      {
        "id": "skz-travellog-2",
        "placeId": "bupyeong",
        "name": "부평깡통시장",
        "minutes": 60,
        "note": "SKZ CODE 부산 여행 촬영지",
        "productIds": []
      },
      {
        "id": "skz-travellog-3",
        "placeId": "gamcheon",
        "name": "감천문화마을",
        "minutes": 60,
        "note": "SKZ CODE 부산 여행 촬영지",
        "productIds": []
      }
    ],
    "tags": [
      "스트레이 키즈",
      "프로그램 촬영지",
      "송도 → 부평동 → 감천"
    ],
    "source": "course",
    "image": "/assets/photos/artists/skzbusan.webp"
  },
  {
    "id": "eunji-sky",
    "title": "정은지의 〈하늘바라기〉를 따라",
    "subtitle": "해운대구 · 송정에서 달맞이길 · 도보 + 버스",
    "author": "Buust",
    "avatar": "B",
    "nation": "🇰🇷",
    "duration": "예상 3시간",
    "review": "",
    "stops": [
      {
        "id": "eunji-sky-1",
        "placeId": "oldsongjeong",
        "name": "옛 송정역",
        "minutes": 30,
        "note": "〈하늘바라기〉 MV 촬영지 · 옛 역사",
        "productIds": []
      },
      {
        "id": "eunji-sky-2",
        "placeId": "songjeong",
        "name": "송정해수욕장",
        "minutes": 45,
        "note": "〈하늘바라기〉 MV 촬영지 · 송정 바다",
        "productIds": []
      },
      {
        "id": "eunji-sky-3",
        "placeId": "dalmaji",
        "name": "달맞이길",
        "minutes": 45,
        "note": "〈하늘바라기〉 MV 촬영지 · 해안도로",
        "productIds": []
      }
    ],
    "tags": [
      "정은지",
      "MV 촬영지",
      "해운대구"
    ],
    "source": "course",
    "image": "/assets/photos/artists/eunjisky.webp"
  },
  {
    "id": "busanblues",
    "title": "지민·슈가의 BUSAN BLUES",
    "subtitle": "기장 → 해운대 → 수영 · 대중교통 + 도보",
    "author": "Buust",
    "avatar": "B",
    "nation": "🇰🇷",
    "duration": "예상 4시간 30분",
    "review": "",
    "stops": [
      {
        "id": "busanblues-1",
        "placeId": "gijangmarket",
        "name": "기장시장",
        "minutes": 60,
        "note": "캠페인 속 장소",
        "productIds": []
      },
      {
        "id": "busanblues-2",
        "placeId": "songjeong",
        "name": "송정해수욕장",
        "minutes": 45,
        "note": "캠페인 속 장소",
        "productIds": []
      },
      {
        "id": "busanblues-3",
        "placeId": "gwangalli",
        "name": "광안리해수욕장",
        "minutes": 45,
        "note": "광안대교 촬영을 위한 해변 조망점",
        "productIds": []
      }
    ],
    "tags": [
      "지민·슈가",
      "캠페인 장소",
      "기장 → 해운대 → 수영"
    ],
    "source": "course",
    "image": "/assets/photos/artists/busanblues.jpg"
  },
  {
    "id": "bts",
    "title": "지민의 다대포 노을",
    "subtitle": "서부산 · 사하구 · 버스·도시철도 + 도보",
    "author": "Buust",
    "avatar": "B",
    "nation": "🇰🇷",
    "duration": "예상 3시간 30분",
    "review": "",
    "stops": [
      {
        "id": "bts-1",
        "placeId": "gamcheon",
        "name": "감천문화마을",
        "minutes": 60,
        "note": "팬 포토 스팟 · 지민·정국 벽화",
        "productIds": []
      },
      {
        "id": "bts-2",
        "placeId": "dadaepo",
        "name": "다대포해수욕장",
        "minutes": 60,
        "note": "지민 방문지 · BANGTANTV 여행 영상",
        "productIds": []
      }
    ],
    "tags": [
      "지민",
      "방문지 + 팬 테마",
      "서부산"
    ],
    "source": "course",
    "image": "/assets/photos/artists/jimin-vlog.jpg"
  },
  {
    "id": "blackpink",
    "title": "BLACKPINK의 부산 개막 무대",
    "subtitle": "연제구 → 부산진구 · 대중교통 + 도보",
    "author": "Buust",
    "avatar": "B",
    "nation": "🇰🇷",
    "duration": "예상 2시간 30분",
    "review": "",
    "stops": [
      {
        "id": "blackpink-1",
        "placeId": "asiad",
        "name": "부산아시아드주경기장",
        "minutes": 45,
        "note": "BLACKPINK 실제 개막 공연장 · 2017",
        "productIds": []
      },
      {
        "id": "blackpink-2",
        "placeId": "citizens",
        "name": "부산시민공원",
        "minutes": 60,
        "note": "같은 축제의 별도 파크콘서트 장소",
        "productIds": []
      }
    ],
    "tags": [
      "BLACKPINK",
      "공연 기록",
      "연제구 → 부산진구"
    ],
    "source": "course",
    "image": "/assets/photos/artists/blackpink.jpg"
  }
];

export const celebrityDetails: Record<string, CelebrityDetail> = {
  "newjeanscode": {
    "artist": "NewJeans",
    "kind": "프로그램 촬영지",
    "description": "뉴진스가 다대포에서 ‘Attention’에 맞춰 펼쳐지는 분수를 보고, 부평깡통시장을 둘러보고, 광안리 바다를 배경으로 포스터를 촬영한 장면을 따라가요. 세 촬영지를 서쪽에서 동쪽으로 이은 코스예요. 방문 순서와 예상 시간은 Buust가 구성한 여행 제안이에요.",
    "credit": "VISIT BUSAN · 광안리 촬영 비하인드 5화",
    "url": "https://www.youtube.com/watch?v=N7Pg3eyYaVg",
    "sources": [
      {
        "label": "부산광역시 · 프로그램 촬영지 기록",
        "url": "https://www.busan.go.kr/nbtnewsBU/1552780"
      },
      {
        "label": "한국관광공사 · 뉴진스 코드 촬영지 코스",
        "url": "https://english.visitkorea.or.kr/svc/whereToGo/hdrdslt/hdrdsltView.do?crsSn=346572"
      },
      {
        "label": "비짓부산 · 다대포 ‘Attention’ 분수 장면",
        "url": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000202002001000&uc_seq=1417"
      },
      {
        "label": "사진 · 다대포해수욕장 · 부산관광아카이브 · 공공누리 제1유형",
        "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA017693"
      },
      {
        "label": "사진 · 부평깡통시장 · (주)써머트리 · 부산관광아카이브 · 공공누리 제1유형",
        "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA004047"
      },
      {
        "label": "사진 · 광안리해수욕장 · (주)써머트리 · 부산관광아카이브 · 공공누리 제1유형",
        "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA002835"
      }
    ],
    "stopDetails": [
      {
        "id": "newjeanscode-1",
        "photo": "/assets/photos/places/dadaepo.jpg",
        "label": "프로그램 촬영지 · 꿈의 낙조분수",
        "tip": "해변 입구의 분수광장에서 물줄기가 가장 높이 솟는 순간을 담아보세요."
      },
      {
        "id": "newjeanscode-2",
        "photo": "/assets/photos/places/bupyeong.jpg",
        "label": "프로그램 촬영지 · 시장 탐방",
        "tip": "시장 입구에서 간판을 한 장 찍고, 골목에서 고른 간식도 가까이 담아보세요."
      },
      {
        "id": "newjeanscode-3",
        "photo": "/assets/photos/places/gwangalli.jpg",
        "label": "공식 포스터 촬영 비하인드 · 해변",
        "tip": "친구들과 바다를 등지고 모여 보세요. 공식 표지처럼 서로 다른 손동작을 하고 단체 컷을 찍어요."
      }
    ]
  },
  "iu-night": {
    "artist": "아이유",
    "kind": "MV 촬영지",
    "description": "부산역에서 출발해 아이유가 〈밤편지〉를 촬영한 문화공감 수정으로 가요. MV의 따뜻한 나무색을 기억해 두었다가, 가옥 앞에서 창살과 처마가 겹치는 각도를 찾아보세요. 방문 순서와 예상 시간은 Buust가 구성한 여행 제안이에요.",
    "credit": "1theK · 아이유 〈밤편지〉 공식 MV",
    "url": "https://www.youtube.com/watch?v=BzYnNdJhZQw",
    "sources": [
      {
        "label": "1theK · 아이유 〈밤편지〉 공식 MV",
        "url": "https://www.youtube.com/watch?v=BzYnNdJhZQw"
      },
      {
        "label": "부산시보 · 아이유 촬영지 기록",
        "url": "https://www.busan.go.kr/news/storyreport/view?dataNo=60007"
      },
      {
        "label": "국가유산청 · 수정동 가옥",
        "url": "https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=4412103300000"
      },
      {
        "label": "사진 · 부산역 · 하이픈그룹 · 부산관광아카이브 · 공공누리 제1유형",
        "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA015482"
      }
    ],
    "stopDetails": [
      {
        "id": "iu-night-1",
        "photo": "/assets/photos/places/station.jpg",
        "label": "여행 출발점",
        "tip": "광장에서 유리 역사와 부산역 글자를 담아 여행의 첫 장을 남겨요."
      },
      {
        "id": "iu-night-2",
        "photo": "/assets/photos/places/sujeonghouse.webp",
        "label": "〈밤편지〉 MV 촬영지",
        "tip": "대문 앞에서 지붕 곡선과 나무 창틀이 함께 보이는 자리로 한 걸음 물러서 보세요."
      }
    ]
  },
  "jk": {
    "artist": "정국",
    "kind": "팬 테마",
    "description": "감천의 지민·정국 벽화와 하늘마루 전망대를 잇는 팬 테마 코스예요. 두 지점은 팬들이 방문하는 포토스팟이에요. 방문 순서와 예상 시간은 Buust가 구성한 여행 제안이에요.",
    "credit": "부산관광공사 · 부산관광아카이브 · 공공누리 제1유형",
    "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA004901",
    "sources": [
      {
        "label": "사하구 · 감천문화마을 주요시설 안내도",
        "url": "https://www.saha.go.kr/tour/Downfiles/2026_saha_tour_map01_kor.pdf"
      },
      {
        "label": "아래모래 · 감천 벽화와 하늘마루 안내",
        "url": "https://aremore.kr/"
      },
      {
        "label": "사진 · 지민·정국 벽화 · 비짓부산 · 부산 관광포털",
        "url": "https://www.visitbusan.net/index.do?menuCd=DOM_000000201001001000&uc_seq=365&lang_cd=ko"
      }
    ],
    "stopDetails": [
      {
        "id": "jk-1",
        "photo": "/assets/photos/gallery/gamcheon/03.webp",
        "label": "팬 포토스팟",
        "tip": "벽화를 배경으로 골목 안쪽에서 촬영해 보세요."
      },
      {
        "id": "jk-2",
        "photo": "/assets/photos/places/gamcheon.jpg",
        "label": "마을 전망",
        "tip": "전망대에서 낮은 지붕들이 겹쳐 보이는 방향을 바라보고 찍어보세요."
      }
    ]
  },
  "skz-travellog": {
    "artist": "스트레이 키즈",
    "kind": "프로그램 촬영지",
    "description": "아이엔의 고향을 찾은 멤버들이 바다를 보고 시장을 돌아본 〈SKZ CODE〉 촬영지를 잇는 코스예요. 한국관광공사가 소개한 장소 중 송도·부평·감천을 하루 동선으로 묶었어요. 방문 순서와 예상 시간은 Buust가 구성한 여행 제안이에요.",
    "credit": "Stray Kids · SKZ CODE 100화 공식 영상",
    "url": "https://www.youtube.com/watch?v=wQvbvIJttDc",
    "sources": [
      {
        "label": "Stray Kids · SKZ CODE 100화 공식 영상",
        "url": "https://www.youtube.com/watch?v=wQvbvIJttDc"
      },
      {
        "label": "한국관광공사 · 스트레이 키즈의 부산 촬영지 5곳",
        "url": "https://english.visitkorea.or.kr/svc/contents/contentsView.do?dataSetId=221&menuSn=862&vcontsId=1591391"
      },
      {
        "label": "한국관광공사 · 멤버들의 방문 장소와 여행 팁",
        "url": "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=1595454"
      },
      {
        "label": "사진 · 송도해수욕장 · 부산광역시 · 비짓부산",
        "url": "https://www.visitbusan.net/index.do?menuCd=DOM_000000201001001000&uc_seq=286&lang_cd=ko"
      },
      {
        "label": "사진 · 부평깡통시장 · (주)써머트리 · 부산관광아카이브 · 공공누리 제1유형",
        "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA004047"
      },
      {
        "label": "사진 · 감천문화마을 · 부산관광공사 · 부산관광아카이브 · 공공누리 제1유형",
        "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA004901"
      }
    ],
    "stopDetails": [
      {
        "id": "skz-travellog-1",
        "photo": "/assets/photos/places/songdo.webp",
        "label": "SKZ CODE 부산 여행 촬영지",
        "tip": "모래사장에서 바다 위를 건너는 케이블카를 올려다보며 찍어보세요."
      },
      {
        "id": "skz-travellog-2",
        "photo": "/assets/photos/places/bupyeong.jpg",
        "label": "SKZ CODE 부산 여행 촬영지",
        "tip": "시장 골목 안으로 이어지는 간판과 방금 산 간식을 함께 담아요."
      },
      {
        "id": "skz-travellog-3",
        "photo": "/assets/photos/places/gamcheon.jpg",
        "label": "SKZ CODE 부산 여행 촬영지",
        "tip": "계단 위 열린 전망에서 언덕의 알록달록한 집을 한 장에 담아요."
      }
    ]
  },
  "eunji-sky": {
    "artist": "정은지",
    "kind": "MV 촬영지",
    "description": "한국문화정보원에 기록된 정은지 〈하늘바라기〉 촬영지 세 곳을 이어요. 옛 송정역과 해변은 걸어서 둘러보고, 달맞이길에선 나무 너머로 보이는 바다를 찾아보세요. 방문 순서와 예상 시간은 Buust가 구성한 여행 제안이에요.",
    "credit": "1theK · 정은지 〈하늘바라기〉 공식 MV",
    "url": "https://www.youtube.com/watch?v=nzDO6tAB6ng",
    "sources": [
      {
        "label": "1theK · 정은지 〈하늘바라기〉 공식 MV",
        "url": "https://www.youtube.com/watch?v=nzDO6tAB6ng"
      },
      {
        "label": "한국문화정보원 · 미디어콘텐츠 영상 촬영지 데이터",
        "url": "https://www.data.go.kr/data/15111405/fileData.do"
      },
      {
        "label": "국가유산청 · 부산 송정역",
        "url": "https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=4412103020000"
      },
      {
        "label": "사진 · 송정해수욕장 · 부산관광시민기자 권기학 · 부산관광아카이브 · 공공누리 제1유형",
        "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA004544"
      },
      {
        "label": "사진 · 달맞이길 · 써머트리·신경민 · 부산관광아카이브 · 공공누리 제1유형",
        "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA018159"
      }
    ],
    "stopDetails": [
      {
        "id": "eunji-sky-1",
        "photo": "/assets/photos/places/oldsongjeong.webp",
        "label": "〈하늘바라기〉 MV 촬영지 · 옛 역사",
        "tip": "옛 역사 정면에서 송정역 이름과 박공지붕을 한 프레임에 담아요."
      },
      {
        "id": "eunji-sky-2",
        "photo": "/assets/photos/places/songjeong.jpg",
        "label": "〈하늘바라기〉 MV 촬영지 · 송정 바다",
        "tip": "파도가 빠진 자리에 비친 하늘을 담아 역에서 시작한 사진 두 장을 짝지어요."
      },
      {
        "id": "eunji-sky-3",
        "photo": "/assets/photos/places/dalmaji.webp",
        "label": "〈하늘바라기〉 MV 촬영지 · 해안도로",
        "tip": "보행로에서 나무가 드리운 길의 곡선을 담아보세요."
      }
    ]
  },
  "busanblues": {
    "artist": "지민·슈가",
    "kind": "캠페인 장소",
    "description": "한국관광공사가 캠페인에 소개한 시장·해변·다리를 동쪽에서 서쪽으로 이어요. 마지막 정류장은 광안대교 야경을 찍기 좋은 광안리해수욕장이에요. 방문 순서와 예상 시간은 Buust가 구성한 여행 제안이에요.",
    "credit": "한국관광공사 Imagine Your Korea · 부산블루스 공식 영상 표지",
    "url": "https://www.youtube.com/watch?v=NLxgGRElMbs",
    "sources": [
      {
        "label": "한국관광공사 · 2022 필 더 리듬 오브 코리아 with. 방탄소년단",
        "url": "https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=e3dfdaf1-241d-4d8f-a228-11ea78527c25"
      },
      {
        "label": "사진 · 기장시장 · 부산광역시, 2020 · 공공누리 제1유형",
        "url": "https://www.kogl.or.kr/recommend/recommendDivView.do?division=img&recommendIdx=14895"
      },
      {
        "label": "사진 · 송정해수욕장 · 부산관광시민기자 권기학 · 부산관광아카이브 · 공공누리 제1유형",
        "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA004544"
      },
      {
        "label": "사진 · 광안리해수욕장 · (주)써머트리 · 부산관광아카이브 · 공공누리 제1유형",
        "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA002835"
      }
    ],
    "stopDetails": [
      {
        "id": "busanblues-1",
        "photo": "/assets/photos/places/gijangmarket.jpg",
        "label": "캠페인 속 장소",
        "tip": "시장 입구에서 간판과 늘어선 가게를 한 프레임에 담아요."
      },
      {
        "id": "busanblues-2",
        "photo": "/assets/photos/places/songjeong.jpg",
        "label": "캠페인 속 장소",
        "tip": "송정 해변의 넓은 모래사장과 밀려오는 파도를 나란히 담아요."
      },
      {
        "id": "busanblues-3",
        "photo": "/assets/photos/places/gwangalli.jpg",
        "label": "광안대교 촬영을 위한 해변 조망점",
        "tip": "해변 산책로에서 다리의 두 주탑과 물에 비친 불빛을 담아요."
      }
    ]
  },
  "bts": {
    "artist": "지민",
    "kind": "방문지 + 팬 테마",
    "description": "감천의 지민·정국 벽화에서 출발해, 지민이 여행 영상을 남긴 다대포에서 해 질 녘을 맞는 코스예요. 두 장소를 이 순서로 묶은 건 Buust의 제안이에요.",
    "credit": "BANGTANTV · 지민 다대포 브이로그 공식 표지",
    "url": "https://www.youtube.com/watch?v=C_CWm5cYX_s",
    "sources": [
      {
        "label": "비짓부산 · BTS 부산 콘서트 기념, 다시 찾은 부산여행 코스 〈지민편〉",
        "url": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201013001000&uc_seq=1324"
      },
      {
        "label": "한국관광공사 · 부산 BTS 여행지",
        "url": "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=1589997"
      },
      {
        "label": "사진 · 감천문화마을 · 부산관광공사 · 부산관광아카이브 · 공공누리 제1유형",
        "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA004901"
      },
      {
        "label": "사진 · 다대포해수욕장 · 부산관광아카이브 · 공공누리 제1유형",
        "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA017693"
      }
    ],
    "stopDetails": [
      {
        "id": "bts-1",
        "photo": "/assets/photos/places/gamcheon.jpg",
        "label": "팬 포토 스팟 · 지민·정국 벽화",
        "tip": "벽화와 산비탈 집들이 함께 보이는 각도를 찾아보세요."
      },
      {
        "id": "bts-2",
        "photo": "/assets/photos/places/dadaepo.jpg",
        "label": "지민 방문지 · BANGTANTV 여행 영상",
        "tip": "물이 빠진 모래 위에 노을이 비칠 때, 수평선을 낮게 두고 한 컷."
      }
    ]
  },
  "blackpink": {
    "artist": "BLACKPINK",
    "kind": "공연 기록",
    "description": "SBS가 촬영한 2017 부산원아시아페스티벌 개막 무대에서 출발해요. 두 번째 장소인 시민공원은 같은 축제의 별도 파크콘서트가 열린 곳이에요. 방문 순서와 예상 시간은 Buust가 구성한 여행 제안이에요.",
    "credit": "SBS연예뉴스 · 사진 김현철 기자",
    "url": "https://ent.sbs.co.kr/news/article.do?article_id=E10008805408",
    "sources": [
      {
        "label": "SBS연예뉴스 · 2017 BOF 블랙핑크 현장 기사",
        "url": "https://ent.sbs.co.kr/news/article.do?article_id=E10008805408"
      },
      {
        "label": "부산광역시 · 부산원아시아페스티벌 2017",
        "url": "https://www.busan.go.kr/news/totalnews01/view?dataNo=59282"
      },
      {
        "label": "부산문화회관 · 2017년 10월 축제 안내",
        "url": "https://www.bscc.or.kr/ebook/assets/pdf/201710.pdf#page=42"
      },
      {
        "label": "사진 · 부산아시아드주경기장 · 애콜라이트 · Wikimedia Commons · CC BY-SA 3.0 (크기 조정)",
        "url": "https://commons.wikimedia.org/wiki/File:BusanAsiadStadium.jpg"
      },
      {
        "label": "사진 · 부산시민공원 · (주)써머트리 · 부산관광아카이브 · 공공누리 제1유형",
        "url": "https://www.visitbusan.net/archive/dataSearch/view.nm?dataSid=METADATA002785"
      }
    ],
    "stopDetails": [
      {
        "id": "blackpink-1",
        "photo": "/assets/photos/places/asiad.jpg",
        "label": "BLACKPINK 실제 개막 공연장 · 2017",
        "tip": "경기장 바깥에서 물결 모양 지붕의 곡선을 담아요."
      },
      {
        "id": "blackpink-2",
        "photo": "/assets/photos/places/citizens.jpg",
        "label": "같은 축제의 별도 파크콘서트 장소",
        "tip": "공원 산책로에서 넓은 잔디광장이 열리는 순간을 담아요."
      }
    ]
  }
};

