import type { Product } from './types';

// Merchant locations come from the supplied HTML. All offers and prices are demo data.
export type ShopLandmark = { id: string; placeId: string; name: string; description: string; area: string; latitude: number; longitude: number };
export type NearbyMerchant = { id: string; name: string; category: 'restaurant' | 'cafe'; district: string; address: string; menu: string; photo: string; latitude: number; longitude: number; sourceUrl: string; productIds: string[] };
export const localShopProducts: Product[] = [
  {
    "id": "local-vb-1441",
    "merchant": "미청식당",
    "title": "앙장구 비빔밥 식사권",
    "category": "restaurant",
    "kind": "식사권",
    "price": 0.104,
    "originalPrice": 0.13,
    "image": "/assets/photos/shops/vb-1441.jpg",
    "district": "기장군",
    "rating": 4.7,
    "benefit": "20% 혜택",
    "description": "미청식당의 앙장구 비빔밥을 즐기는 예시 이용권입니다. 제휴·가격·후기는 화면 시연용이며 실제 구매는 이루어지지 않아요."
  },
  {
    "id": "local-vb-1441-discount",
    "merchant": "미청식당",
    "title": "식사 금액 15% 할인권",
    "category": "restaurant",
    "kind": "할인권",
    "price": 0.012,
    "originalPrice": 0.016,
    "image": "/assets/photos/shops/vb-1441.jpg",
    "district": "기장군",
    "rating": 4.7,
    "benefit": "식사 금액 15% 할인",
    "description": "매장에서 식사 금액의 15%를 할인받는 예시권입니다. 식사값은 별도이며 실제 제휴나 결제가 이루어지지 않습니다."
  },
  {
    "id": "local-vb-146",
    "merchant": "금수복국 해운대본점",
    "title": "은복지리탕 식사권",
    "category": "restaurant",
    "kind": "식사권",
    "price": 0.096,
    "originalPrice": 0.12,
    "image": "/assets/photos/shops/vb-146.jpg",
    "district": "해운대구",
    "rating": 4.7,
    "benefit": "20% 혜택",
    "description": "금수복국 해운대본점의 은복지리탕을 즐기는 예시 이용권입니다. 제휴·가격·후기는 화면 시연용이며 실제 구매는 이루어지지 않아요."
  },
  {
    "id": "local-vb-146-discount",
    "merchant": "금수복국 해운대본점",
    "title": "식사 금액 15% 할인권",
    "category": "restaurant",
    "kind": "할인권",
    "price": 0.012,
    "originalPrice": 0.016,
    "image": "/assets/photos/shops/vb-146.jpg",
    "district": "해운대구",
    "rating": 4.7,
    "benefit": "식사 금액 15% 할인",
    "description": "매장에서 식사 금액의 15%를 할인받는 예시권입니다. 식사값은 별도이며 실제 제휴나 결제가 이루어지지 않습니다."
  },
  {
    "id": "local-vb-1460",
    "merchant": "올드머그",
    "title": "시나몬 크림라떼 1잔 음료권",
    "category": "cafe",
    "kind": "음료권",
    "price": 0.032,
    "originalPrice": 0.04,
    "image": "/assets/photos/shops/vb-1460.jpg",
    "district": "해운대구",
    "rating": 4.7,
    "benefit": "20% 혜택",
    "description": "올드머그의 시나몬 크림라떼 1잔을 즐기는 예시 이용권입니다. 제휴·가격·후기는 화면 시연용이며 실제 구매는 이루어지지 않아요."
  },
  {
    "id": "local-vb-942",
    "merchant": "다리집 본점",
    "title": "떡볶이 1인분 식사권",
    "category": "restaurant",
    "kind": "식사권",
    "price": 0.036,
    "originalPrice": 0.045,
    "image": "/assets/photos/shops/vb-942.jpg",
    "district": "수영구",
    "rating": 4.7,
    "benefit": "20% 혜택",
    "description": "다리집 본점의 떡볶이 1인분을 즐기는 예시 이용권입니다. 제휴·가격·후기는 화면 시연용이며 실제 구매는 이루어지지 않아요."
  },
  {
    "id": "local-vb-942-discount",
    "merchant": "다리집 본점",
    "title": "식사 금액 15% 할인권",
    "category": "restaurant",
    "kind": "할인권",
    "price": 0.012,
    "originalPrice": 0.016,
    "image": "/assets/photos/shops/vb-942.jpg",
    "district": "수영구",
    "rating": 4.7,
    "benefit": "식사 금액 15% 할인",
    "description": "매장에서 식사 금액의 15%를 할인받는 예시권입니다. 식사값은 별도이며 실제 제휴나 결제가 이루어지지 않습니다."
  },
  {
    "id": "local-vb-1527",
    "merchant": "이가네떡볶이",
    "title": "떡볶이 1인분 식사권",
    "category": "restaurant",
    "kind": "식사권",
    "price": 0.028,
    "originalPrice": 0.035,
    "image": "/assets/photos/shops/vb-1527.jpg",
    "district": "중구",
    "rating": 4.7,
    "benefit": "20% 혜택",
    "description": "이가네떡볶이의 떡볶이 1인분을 즐기는 예시 이용권입니다. 제휴·가격·후기는 화면 시연용이며 실제 구매는 이루어지지 않아요."
  },
  {
    "id": "local-vb-1527-discount",
    "merchant": "이가네떡볶이",
    "title": "식사 금액 15% 할인권",
    "category": "restaurant",
    "kind": "할인권",
    "price": 0.012,
    "originalPrice": 0.016,
    "image": "/assets/photos/shops/vb-1527.jpg",
    "district": "중구",
    "rating": 4.7,
    "benefit": "식사 금액 15% 할인",
    "description": "매장에서 식사 금액의 15%를 할인받는 예시권입니다. 식사값은 별도이며 실제 제휴나 결제가 이루어지지 않습니다."
  },
  {
    "id": "local-vb-1278",
    "merchant": "금용만두",
    "title": "찐만두 식사권",
    "category": "restaurant",
    "kind": "식사권",
    "price": 0.04,
    "originalPrice": 0.05,
    "image": "/assets/photos/shops/vb-1278.jpg",
    "district": "북구",
    "rating": 4.7,
    "benefit": "20% 혜택",
    "description": "금용만두의 찐만두을 즐기는 예시 이용권입니다. 제휴·가격·후기는 화면 시연용이며 실제 구매는 이루어지지 않아요."
  },
  {
    "id": "local-vb-1278-discount",
    "merchant": "금용만두",
    "title": "식사 금액 15% 할인권",
    "category": "restaurant",
    "kind": "할인권",
    "price": 0.012,
    "originalPrice": 0.016,
    "image": "/assets/photos/shops/vb-1278.jpg",
    "district": "북구",
    "rating": 4.7,
    "benefit": "식사 금액 15% 할인",
    "description": "매장에서 식사 금액의 15%를 할인받는 예시권입니다. 식사값은 별도이며 실제 제휴나 결제가 이루어지지 않습니다."
  },
  {
    "id": "local-vb-138",
    "merchant": "장수장 꼬리곰탕",
    "title": "꼬리곰탕 식사권",
    "category": "restaurant",
    "kind": "식사권",
    "price": 0.12,
    "originalPrice": 0.15,
    "image": "/assets/photos/shops/vb-138.jpg",
    "district": "북구",
    "rating": 4.7,
    "benefit": "20% 혜택",
    "description": "장수장 꼬리곰탕의 꼬리곰탕을 즐기는 예시 이용권입니다. 제휴·가격·후기는 화면 시연용이며 실제 구매는 이루어지지 않아요."
  },
  {
    "id": "local-vb-138-discount",
    "merchant": "장수장 꼬리곰탕",
    "title": "식사 금액 15% 할인권",
    "category": "restaurant",
    "kind": "할인권",
    "price": 0.012,
    "originalPrice": 0.016,
    "image": "/assets/photos/shops/vb-138.jpg",
    "district": "북구",
    "rating": 4.7,
    "benefit": "식사 금액 15% 할인",
    "description": "매장에서 식사 금액의 15%를 할인받는 예시권입니다. 식사값은 별도이며 실제 제휴나 결제가 이루어지지 않습니다."
  },
  {
    "id": "local-vb-960",
    "merchant": "디에이블 부산송도점",
    "title": "디에이블 파스타 식사권",
    "category": "restaurant",
    "kind": "식사권",
    "price": 0.112,
    "originalPrice": 0.14,
    "image": "/assets/photos/shops/vb-960.jpg",
    "district": "서구",
    "rating": 4.7,
    "benefit": "20% 혜택",
    "description": "디에이블 부산송도점의 디에이블 파스타을 즐기는 예시 이용권입니다. 제휴·가격·후기는 화면 시연용이며 실제 구매는 이루어지지 않아요."
  },
  {
    "id": "local-vb-960-discount",
    "merchant": "디에이블 부산송도점",
    "title": "식사 금액 15% 할인권",
    "category": "restaurant",
    "kind": "할인권",
    "price": 0.012,
    "originalPrice": 0.016,
    "image": "/assets/photos/shops/vb-960.jpg",
    "district": "서구",
    "rating": 4.7,
    "benefit": "식사 금액 15% 할인",
    "description": "매장에서 식사 금액의 15%를 할인받는 예시권입니다. 식사값은 별도이며 실제 제휴나 결제가 이루어지지 않습니다."
  },
  {
    "id": "local-vb-198",
    "merchant": "신창국밥 본점",
    "title": "왕순대국밥 식사권",
    "category": "restaurant",
    "kind": "식사권",
    "price": 0.064,
    "originalPrice": 0.08,
    "image": "/assets/photos/shops/vb-198.jpg",
    "district": "서구",
    "rating": 4.7,
    "benefit": "20% 혜택",
    "description": "신창국밥 본점의 왕순대국밥을 즐기는 예시 이용권입니다. 제휴·가격·후기는 화면 시연용이며 실제 구매는 이루어지지 않아요."
  },
  {
    "id": "local-vb-198-discount",
    "merchant": "신창국밥 본점",
    "title": "식사 금액 15% 할인권",
    "category": "restaurant",
    "kind": "할인권",
    "price": 0.012,
    "originalPrice": 0.016,
    "image": "/assets/photos/shops/vb-198.jpg",
    "district": "서구",
    "rating": 4.7,
    "benefit": "식사 금액 15% 할인",
    "description": "매장에서 식사 금액의 15%를 할인받는 예시권입니다. 식사값은 별도이며 실제 제휴나 결제가 이루어지지 않습니다."
  }
];

export const localMerchants: NearbyMerchant[] = [
  {
    "id": "vb-174",
    "name": "웨이브온커피",
    "category": "cafe",
    "district": "기장군",
    "address": "기장군 장안읍 해맞이로 286",
    "menu": "월내 라떼",
    "photo": "/assets/photos/shops/vb-174.jpg",
    "latitude": 35.32225,
    "longitude": 129.26979,
    "sourceUrl": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201002001000&uc_seq=174",
    "productIds": [
      "cafe-sunset"
    ]
  },
  {
    "id": "vb-1441",
    "name": "미청식당",
    "category": "restaurant",
    "district": "기장군",
    "address": "기장군 일광읍 기장해안로 1303",
    "menu": "앙장구 비빔밥",
    "photo": "/assets/photos/shops/vb-1441.jpg",
    "latitude": 35.260254,
    "longitude": 129.2332,
    "sourceUrl": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201002001000&uc_seq=1441",
    "productIds": [
      "local-vb-1441",
      "local-vb-1441-discount"
    ]
  },
  {
    "id": "vb-146",
    "name": "금수복국 해운대본점",
    "category": "restaurant",
    "district": "해운대구",
    "address": "해운대구 중동1로43번길 23",
    "menu": "은복지리탕",
    "photo": "/assets/photos/shops/vb-146.jpg",
    "latitude": 35.16243,
    "longitude": 129.1645,
    "sourceUrl": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201002001000&uc_seq=146",
    "productIds": [
      "local-vb-146",
      "local-vb-146-discount"
    ]
  },
  {
    "id": "vb-1460",
    "name": "올드머그",
    "category": "cafe",
    "district": "해운대구",
    "address": "해운대구 송정구덕포길 122, 1층",
    "menu": "시나몬 크림라떼 1잔",
    "photo": "/assets/photos/shops/vb-1460.jpg",
    "latitude": 35.17039,
    "longitude": 129.19714,
    "sourceUrl": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201002001000&uc_seq=1460",
    "productIds": [
      "local-vb-1460"
    ]
  },
  {
    "id": "vb-942",
    "name": "다리집 본점",
    "category": "restaurant",
    "district": "수영구",
    "address": "수영구 남천바다로10번길 70 101호",
    "menu": "떡볶이 1인분",
    "photo": "/assets/photos/shops/vb-942.jpg",
    "latitude": 35.146637,
    "longitude": 129.11076,
    "sourceUrl": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201002001000&uc_seq=942",
    "productIds": [
      "local-vb-942",
      "local-vb-942-discount"
    ]
  },
  {
    "id": "vb-959",
    "name": "홍옥당",
    "category": "cafe",
    "district": "수영구",
    "address": "부산 수영구 남천동로 108번길 49",
    "menu": "단팥빵 1개",
    "photo": "/assets/photos/shops/vb-959.jpg",
    "latitude": 35.146893,
    "longitude": 129.11392,
    "sourceUrl": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201002001000&uc_seq=959",
    "productIds": [
      "cafe-wave"
    ]
  },
  {
    "id": "vb-1527",
    "name": "이가네떡볶이",
    "category": "restaurant",
    "district": "중구",
    "address": "중구 부평1길 48",
    "menu": "떡볶이 1인분",
    "photo": "/assets/photos/shops/vb-1527.jpg",
    "latitude": 35.10156,
    "longitude": 129.02602,
    "sourceUrl": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201002001000&uc_seq=1527",
    "productIds": [
      "local-vb-1527",
      "local-vb-1527-discount"
    ]
  },
  {
    "id": "vb-1467",
    "name": "바우노바",
    "category": "cafe",
    "district": "중구",
    "address": "중구 광복로 97번길 6",
    "menu": "아메리카노 1잔",
    "photo": "/assets/photos/shops/vb-1467.jpg",
    "latitude": 35.099163,
    "longitude": 129.03558,
    "sourceUrl": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201002001000&uc_seq=1467",
    "productIds": [
      "cafe-discount"
    ]
  },
  {
    "id": "vb-1278",
    "name": "금용만두",
    "category": "restaurant",
    "district": "북구",
    "address": "구포만세길 75",
    "menu": "찐만두",
    "photo": "/assets/photos/shops/vb-1278.jpg",
    "latitude": 35.205463,
    "longitude": 128.99666,
    "sourceUrl": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201002001000&uc_seq=1278",
    "productIds": [
      "local-vb-1278",
      "local-vb-1278-discount"
    ]
  },
  {
    "id": "vb-138",
    "name": "장수장 꼬리곰탕",
    "category": "restaurant",
    "district": "북구",
    "address": "북구 사상로 577",
    "menu": "꼬리곰탕",
    "photo": "/assets/photos/shops/vb-138.jpg",
    "latitude": 35.19576,
    "longitude": 128.99043,
    "sourceUrl": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201002001000&uc_seq=138",
    "productIds": [
      "local-vb-138",
      "local-vb-138-discount"
    ]
  },
  {
    "id": "vb-960",
    "name": "디에이블 부산송도점",
    "category": "restaurant",
    "district": "서구",
    "address": "부산 서구 충무대로 47 3층",
    "menu": "디에이블 파스타",
    "photo": "/assets/photos/shops/vb-960.jpg",
    "latitude": 35.076706,
    "longitude": 129.01715,
    "sourceUrl": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201002001000&uc_seq=960",
    "productIds": [
      "local-vb-960",
      "local-vb-960-discount"
    ]
  },
  {
    "id": "vb-198",
    "name": "신창국밥 본점",
    "category": "restaurant",
    "district": "서구",
    "address": "서구 보수대로 53",
    "menu": "왕순대국밥",
    "photo": "/assets/photos/shops/vb-198.jpg",
    "latitude": 35.10093,
    "longitude": 129.02254,
    "sourceUrl": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201002001000&uc_seq=198",
    "productIds": [
      "local-vb-198",
      "local-vb-198-discount"
    ]
  },
  {
    "id": "vb-204",
    "name": "쌍둥이돼지국밥 본점",
    "category": "restaurant",
    "district": "남구",
    "address": "남구 유엔평화로 35-1",
    "menu": "돼지국밥",
    "photo": "/assets/photos/shops/vb-204.jpg",
    "latitude": 35.13177,
    "longitude": 129.0923,
    "sourceUrl": "https://www.visitbusan.net/index.do?lang_cd=ko&menuCd=DOM_000000201002001000&uc_seq=204",
    "productIds": [
      "soup-twins"
    ]
  }
];

export const shopLandmarks: ShopLandmark[] = [
  {
    "id": "gwangalli",
    "placeId": "gwangalli",
    "name": "광안리",
    "description": "바다 산책 후 맛있는 한 끼",
    "area": "수영구 · 광안리",
    "latitude": 35.15318,
    "longitude": 129.11887
  },
  {
    "id": "haeundae",
    "placeId": "haeundae",
    "name": "해운대",
    "description": "해변 가까이, 오늘의 맛집",
    "area": "해운대구 · 해운대",
    "latitude": 35.158474,
    "longitude": 129.15987
  },
  {
    "id": "yongdusan",
    "placeId": "yongdusan",
    "name": "부산타워",
    "description": "남포동 골목에서 만나는 부산의 맛",
    "area": "중구 · 남포동",
    "latitude": 35.100723,
    "longitude": 129.03264
  },
  {
    "id": "gamcheon",
    "placeId": "gamcheon",
    "name": "감천문화마을",
    "description": "컬러 골목을 걷고 든든한 한 끼",
    "area": "사하구 · 감천",
    "latitude": 35.095787,
    "longitude": 129.00926
  },
  {
    "id": "songjeong",
    "placeId": "songjeong",
    "name": "송정",
    "description": "파도를 보고 커피 한 잔",
    "area": "해운대구 · 송정",
    "latitude": 35.1786,
    "longitude": 129.19966
  },
  {
    "id": "gijang",
    "placeId": "gijang",
    "name": "해동용궁사",
    "description": "바다 사찰에서 시작하는 기장 여행",
    "area": "기장군 · 용궁사",
    "latitude": 35.188583,
    "longitude": 129.22346
  },
  {
    "id": "songdo",
    "placeId": "songdo",
    "name": "송도해수욕장",
    "description": "바다 위 산책 다음은 맛있는 쉼",
    "area": "서구 · 송도",
    "latitude": 35.07595,
    "longitude": 129.01694
  },
  {
    "id": "hwamyeong",
    "placeId": "hwamyeong",
    "name": "화명생태공원",
    "description": "강변 산책과 북구의 로컬 식당",
    "area": "북구 · 화명",
    "latitude": 35.22568,
    "longitude": 129.00327
  }
];

export function findShopLandmark(id: string) { return shopLandmarks.find(place => place.id === id); }

function distanceKm(a: ShopLandmark, b: NearbyMerchant) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const lat = radians(b.latitude - a.latitude), lon = radians(b.longitude - a.longitude);
  const h = Math.sin(lat / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(lon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function merchantsNear(landmark: ShopLandmark) {
  const ranked = localMerchants.map(merchant => ({ ...merchant, distance: distanceKm(landmark, merchant) })).sort((a, b) => a.distance - b.distance);
  return (['restaurant', 'cafe'] as const).flatMap(category => {
    const candidates = ranked.filter(item => item.category === category);
    const close = candidates.filter(item => item.distance <= 3);
    // Sparse areas show the closest sample shops with their actual straight-line distance.
    return close.length ? close.slice(0, 4) : candidates.filter(item => item.distance <= 12).slice(0, 2);
  }).sort((a, b) => a.distance - b.distance);
}

export const landmarkHotelIds: Record<string, string[]> = {
  haeundae: ['paradise-stay', 'parkhyatt-stay', 'paradise-discount'],
  songjeong: ['paradise-stay', 'paradise-discount'],
  gijang: ['ananti-stay', 'ananti-discount'],
};
