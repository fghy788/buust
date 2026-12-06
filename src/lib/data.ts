import type { Itinerary, Place, Product, Stop } from './types';
import { celebrityCourses, celebrityPlaces } from './celebrity-courses';
import { localShopProducts } from './shop-catalog';
import { attractions, catalogPlaces, foodThemes, makeFoodCourses, normalizeName, restaurantPlaces } from './catalog';
import { withCatalogOffers } from './catalog-offers';

const landmark = (id: string) => `/assets/landmarks/${id}.webp`;
const photo = (id: string, extension = 'jpg') => `/assets/photos/places/${id}.${extension}`;
const shop = (id: string) => `/assets/photos/shops/${id}.jpg`;

// All benefits, prices, partner labels and itineraries in this prototype are sample content.
const curatedPlaces: Place[] = [
  ...celebrityPlaces,
  { id: 'yongdusan', name: '부산타워', district: '중구', category: '야경', description: '부산의 항구와 도시를 한눈에. 용두산공원의 푸른 산책길을 지나 도시 위의 전망을 만나보세요.', image: landmark('yongdusan'), photo: photo('yongdusan', 'webp'), x: 230, y: 385, nation: '🇯🇵', tags: ['전망 명소', '포토스팟', 'Japan spot'] },
  { id: 'gwangalli', name: '광안대교', district: '수영구', category: '바다', description: '바다 위로 이어지는 부산의 밤. 광안리 해변을 따라 걷다 보면 어디서든 나만의 다리 풍경을 찾을 수 있어요.', image: landmark('gwangalli'), photo: photo('gwangalli'), x: 380, y: 325, nation: '🇯🇵', tags: ['노을 산책', '야경', 'Japan spot'] },
  { id: 'haeundae', name: '해운대', district: '해운대구', category: '바다', description: '긴 백사장과 반짝이는 도시가 만나는 곳. 해변 산책부터 달맞이길의 카페까지 느긋하게 이어가 보세요.', image: landmark('haeundae'), photo: photo('haeundae'), x: 460, y: 260, nation: '🇺🇸', tags: ['해변', '포토스팟', '오션뷰'] },
  { id: 'gamcheon', name: '감천문화마을', district: '사하구', category: '문화', description: '파스텔빛 집들이 언덕을 따라 이어지는 마을. 골목마다 숨어 있는 작품과 작은 가게를 천천히 만나보세요.', image: landmark('gamcheon'), photo: photo('gamcheon'), x: 125, y: 460, nation: '🇹🇼', tags: ['골목 산책', '문화', 'Taiwan spot'] },
  { id: 'gijang', name: '해동용궁사', district: '기장군', category: '문화', description: '푸른 바다를 마주한 해안 사찰. 해안 풍경과 산책길을 함께 담을 수 있는 부산의 특별한 장소입니다.', image: landmark('gijang'), photo: photo('gijang'), x: 500, y: 140, nation: '🇯🇵', tags: ['바다 사찰', '일출', '기장'] },
  { id: 'songjeong', name: '송정해수욕장', district: '해운대구', category: '바다', description: '서핑 보드와 느린 커피 한 잔이 어울리는 바다. 해변에서 죽도공원까지 가볍게 걸어보세요.', image: landmark('songjeong'), photo: photo('songjeong'), x: 510, y: 220, nation: '🇦🇺', tags: ['서핑', '해변 카페', '산책'] },
  { id: 'minrak', name: '민락수변공원', district: '수영구', category: '야경', description: '광안대교의 불빛을 가장 가까이 느끼는 물가 산책. 잠깐 앉아 부산의 저녁을 즐겨보세요.', image: landmark('minrak'), photo: '/assets/photos/gallery/gwangalli/02.webp', x: 405, y: 295, nation: '🇰🇷', tags: ['야경', '물가 산책', '휴식'] },
  { id: 'breakwater', name: '민락 방파제', district: '수영구', category: '바다', description: '민락 쪽으로 걸으며 다리가 겹쳐 보이는 각도를 찾아보세요. 바닷바람과 함께하는 작은 포토스팟입니다.', image: landmark('breakwater'), photo: '/assets/photos/gallery/gwangalli/01.webp', x: 410, y: 335, nation: '🇰🇷', tags: ['포토스팟', '노을', '바다'] },
  { id: 'ananti', name: '아난티 코브', district: '기장군', category: '호텔', description: '기장의 푸른 해안과 함께하는 하루. 산책과 여유로운 휴식을 묶은 숙박 플랜을 살펴보세요.', image: landmark('ananticove'), photo: '/assets/photos/hotels/ananticove.webp', x: 540, y: 165, nation: '🇰🇷', tags: ['오션뷰', '스테이', '기장'] },
  { id: 'paradise', name: '파라다이스 부산', district: '해운대구', category: '호텔', description: '해운대 바다 바로 앞에서 시작하는 여행. 해변 산책과 편안한 스테이를 함께 계획해보세요.', image: landmark('paradisebusan'), photo: '/assets/photos/hotels/paradisebusan.webp', x: 485, y: 285, nation: '🇯🇵', tags: ['해변 호텔', '스테이', '해운대'] },
  { id: 'nampo', name: 'BIFF 광장', district: '중구', category: '문화', description: '영화의 거리에서 시장 골목까지. 부산의 오래된 맛과 활기찬 도시의 표정을 만나는 코스입니다.', image: landmark('nampo'), photo: photo('nampo'), x: 195, y: 420, nation: '🇯🇵', tags: ['영화', '길거리 음식', '남포동'] },
  { id: 'songdo', name: '송도해수욕장', district: '서구', category: '바다', description: '바다 위를 걷는 산책로와 케이블카가 만나는 해변. 조금 다른 부산의 남쪽 풍경을 담아보세요.', image: landmark('songdo'), photo: photo('songdo', 'webp'), x: 190, y: 510, nation: '🇰🇷', tags: ['바다', '케이블카', '산책'] },
  { id: 'hwamyeong', name: '화명생태공원', district: '북구', category: '문화', description: '낙동강을 따라 여유롭게 걷는 초록빛 부산. 넓은 공원에서 도시의 속도를 잠시 내려놓아 보세요.', image: landmark('hwamyeongpark'), photo: photo('hwamyeongpark', 'webp'), x: 160, y: 150, nation: '🇰🇷', tags: ['강변', '공원', '피크닉'] },
];

const placeAliases: Record<string, string[]> = {
  yongdusan: ['부산타워'], haeundae: ['해운대해수욕장'],
  gamcheon: ['감천문화마을'], gijang: ['해동용궁사'], hwamyeong: ['화명생태공원'], nampo: ['BIFF광장'],
};
const curatedWithSources = curatedPlaces.map(place => {
  const names = [place.name, ...(placeAliases[place.id] || [])].map(normalizeName);
  const record = attractions.find(item => normalizeName(item.name) === normalizeName(place.name))
    || attractions.find(item => names.includes(normalizeName(item.name)));
  return record ? { ...place, catalogId: record.id, address: record.address, latitude: record.latitude, longitude: record.longitude, description: record.description } : place;
});
export const places: Place[] = [...curatedWithSources, ...catalogPlaces.filter(place => !curatedWithSources.some(existing => existing.catalogId === place.id)), ...restaurantPlaces];

const existingProducts: Product[] = [
  ...localShopProducts,
  { id: 'soup-twins', merchant: '쌍둥이돼지국밥 본점', title: '돼지국밥 식사권', category: 'restaurant', kind: '식사권', price: .068, originalPrice: .085, image: shop('vb-204'), district: '남구', rating: 4.8, benefit: '20% 혜택', description: '따끈한 돼지국밥 한 그릇으로 여행의 에너지를 채워요. 1인 식사 교환 예시 상품입니다.' },
  { id: 'cafe-wave', merchant: '홍옥당', title: '커피와 단팥빵 세트', category: 'cafe', kind: '음료권', price: .030, originalPrice: .040, image: shop('vb-959'), district: '수영구', rating: 4.9, benefit: '25% 혜택', description: '광안리 산책 사이 쉬어가기 좋은 커피와 달콤한 단팥빵. 음료 1잔과 빵 1개 교환 예시입니다.' },
  { id: 'cafe-sunset', merchant: '웨이브온커피', title: '오션뷰 커피 2인권', category: 'cafe', kind: '음료권', price: .055, originalPrice: .070, image: shop('vb-174'), district: '기장군', rating: 4.7, benefit: '커피 2잔', description: '기장 바다를 바라보며 잠시 쉬어가세요. 아메리카노 2잔 교환 예시 상품입니다.' },
  { id: 'seafood-table', merchant: '민락 바다식탁', title: '바다 한 상 2인 식사권', category: 'restaurant', kind: '식사권', price: .180, originalPrice: .225, image: photo('jagalchi'), district: '수영구', rating: 4.8, benefit: '20% 혜택', description: '바다 산책 뒤 함께 나누는 해산물 한 상. 화면 체험을 위한 가상 매장과 예시 상품입니다.' },
  { id: 'milmyeon', merchant: '부산 밀면집', title: '밀면과 만두 세트', category: 'restaurant', kind: '식사권', price: .060, originalPrice: .075, image: shop('vb-146'), district: '해운대구', rating: 4.7, benefit: '세트 혜택', description: '시원한 밀면 한 그릇과 만두 세트. 화면 체험을 위한 가상 매장과 예시 상품입니다.' },
  { id: 'ananti-stay', merchant: '아난티 코브', title: '오션 테라스 1박 이용권', category: 'hotel', kind: '숙박권', price: 1.240, originalPrice: 1.550, image: '/assets/photos/hotels/ananticove.webp', district: '기장군', rating: 4.9, benefit: '20% 혜택', description: '날짜와 인원을 골라 기장의 바다에서 하루 쉬어가세요. 실제 예약이 이루어지지 않는 숙박 체험 상품입니다.' },
  { id: 'paradise-stay', merchant: '파라다이스 부산', title: '해운대 오션뷰 1박', category: 'hotel', kind: '숙박권', price: .980, originalPrice: 1.225, image: '/assets/photos/hotels/paradisebusan.webp', district: '해운대구', rating: 4.9, benefit: '20% 혜택', description: '해변 바로 앞에서 여유롭게 맞는 아침. 실제 예약이 이루어지지 않는 2인 기준 숙박 체험 상품입니다.' },
  { id: 'parkhyatt-stay', merchant: '파크 하얏트 부산', title: '마리나뷰 1박 이용권', category: 'hotel', kind: '숙박권', price: 1.120, originalPrice: 1.400, image: '/assets/photos/hotels/parkhyattbusan.webp', district: '해운대구', rating: 4.8, benefit: '20% 혜택', description: '마리나의 야경과 함께 머무는 부산. 날짜·인원 선택을 경험하는 예시 숙박 상품입니다.' },
  { id: 'ananti-discount', merchant: '아난티 코브', title: '스테이 15% 할인권', category: 'hotel', kind: '할인권', price: .035, originalPrice: .050, image: '/assets/photos/hotels/ananticove.webp', district: '기장군', rating: 4.8, benefit: '숙박 15% 할인', description: '객실 요금 15% 할인 예시권입니다. 객실 이용권과 별도이며 객실료는 포함하지 않습니다.' },
  { id: 'paradise-discount', merchant: '파라다이스 부산', title: '다이닝 20% 할인권', category: 'hotel', kind: '할인권', price: .025, originalPrice: .040, image: '/assets/photos/hotels/paradisebusan.webp', district: '해운대구', rating: 4.7, benefit: '다이닝 20% 할인', description: '다이닝 결제 금액 20% 할인 예시권. 음식 가격은 별도이며 다른 할인과 중복 적용하지 않습니다.' },
  { id: 'cafe-discount', merchant: '바우노바', title: '카페 메뉴 20% 할인권', category: 'cafe', kind: '할인권', price: .010, originalPrice: .015, image: shop('vb-1467'), district: '중구', rating: 4.8, benefit: '메뉴 20% 할인', description: '용두산 산책 뒤 커피 한 잔. 음료 결제 금액 20% 할인 예시권이며 음료값은 별도입니다.' },
  { id: 'dinner-discount', merchant: '민락 바다식탁', title: '저녁 식사 15% 할인권', category: 'restaurant', kind: '할인권', price: .015, originalPrice: .020, image: photo('jagalchi'), district: '수영구', rating: 4.8, benefit: '저녁 15% 할인', description: '식사 결제 금액 15% 할인 예시권. 식사값은 별도이며 가상 매장의 체험 상품입니다.' },
];

export const products: Product[] = withCatalogOffers(existingProducts);
export const productsForRestaurant = (id: string): Product[] => products.filter(product => product.catalogId === id);
const stop = (id: string, placeId: string, name: string, minutes: number, note: string, productIds: string[] = []): Stop => ({ id, placeId, name, minutes, note, productIds });
export const travelRoutes: Itinerary[] = [
  { id: 'yuna-gwangalli', title: '뉴진스 포스터 그 바다에서 민락까지', subtitle: '광안리 → 민락 · 해 질 녘 산책', followed: 'newjeanscode', author: '유나', avatar: '/assets/avatars/yuna.svg', nation: '🇰🇷', duration: '3시간', image: photo('gwangalli'), source: 'travel', tags: ['노을', '산책', '카페'], review: '뉴진스 코드 포스터 비하인드 보고 광안리부터 갔어요! 친구랑 바다 등지고 손동작 다르게 해서 단체 컷 찍고, 민락까지 천천히 걸었더니 딱 노을 시간이더라고요. 해 지기 한 시간 전에 출발하는 거 추천해요 🌅', stops: [stop('yuna-1','gwangalli','광안리해수욕장',45,'광안대교가 다 들어오는 자리를 찾느라 백사장을 왔다 갔다 했어요. 해변 가운데쯤이 제일 잘 나와요.'),stop('yuna-2','breakwater','민락 방파제',30,'방파제 쪽으로 걸어가면 다리가 겹쳐 보이는 각도가 나와요. 이날 찍은 사진 중에 여기가 베스트!',['soup-twins']),stop('yuna-3','minrak','민락수변공원',45,'물가 계단에 앉아서 다리 조명이 켜질 때까지 기다렸어요. 따뜻한 음료 하나 들고 가세요.',['cafe-wave'])] },
  { id: 'haru-haeundae', title: 'BUSAN BLUES 보고 혼자 걸은 두 바다', subtitle: '해운대 → 송정 · 혼자 여행', followed: 'busanblues', author: '하루', avatar: '/assets/avatars/haru.svg', nation: '🇯🇵', duration: '4시간', image: photo('haeundae'), source: 'travel', tags: ['바다', '혼자여행', '커피'], review: 'BUSAN BLUES 보고 송정 바다가 너무 보고 싶어서 도쿄에서 혼자 왔어요. 아침 해운대는 생각보다 한적해서 걷기 좋았고, 송정에서는 서퍼들 구경하면서 커피만 마셨는데 그 시간이 제일 오래 남아요 ☕', stops: [stop('haru-1','haeundae','해운대 해변',60,'아침 7시 해운대는 사람이 거의 없어요. 햇살 따라 해변 끝까지 걸었어요.'),stop('haru-2','paradise','해운대 오션 산책',45,'해변 앞 벤치에서 쉬다가 밀면으로 이른 점심. 시원해서 아침 산책 뒤에 딱이에요.',['milmyeon']),stop('haru-3','songjeong','송정해수욕장',75,'창가 자리에서 서퍼들 보면서 커피 두 잔. 파도 소리만 들어도 좋았어요.',['cafe-sunset'])] },
  { id: 'minji-gamcheon', title: '스트레이 키즈 루트 따라 감천 골목으로', subtitle: '감천 → 남포동 → 부산타워', followed: 'skz-travellog', author: '민지', avatar: '/assets/avatars/minji.svg', nation: '🇰🇷', duration: '3시간 30분', image: photo('gamcheon'), source: 'travel', tags: ['골목', '사진', '문화'], review: 'SKZ CODE 부산편 보고 감천문화마을부터 갔어요. 멤버들이 걷던 골목이라고 생각하니까 계단 오르는 것도 재밌더라고요. 남포동에서 간식 먹고 부산타워에서 마무리! 편한 신발 꼭 신으세요 👟', stops: [stop('minji-1','gamcheon','감천문화마을',90,'큰길에서 한 골목만 들어가도 조용해요. 위에서 파스텔 지붕 내려다보는 사진은 꼭 찍으세요.'),stop('minji-2','nampo','BIFF 광장',45,'시간이 애매해서 부평시장 대신 여기서 길거리 간식 하나씩 나눠 먹었어요.'),stop('minji-3','yongdusan','부산타워',45,'마지막은 부산타워. 항구가 한눈에 보여서 하루 동선이 머릿속에 정리되는 느낌이에요.',['cafe-discount'])] },
  { id: 'leo-nampo', title: '영화의 거리에서 부산타워 야경까지', subtitle: 'BIFF 광장 → 용두산 · 2시간 반', author: '레오', avatar: '/assets/avatars/leo.svg', nation: '🇫🇷', duration: '2시간 30분', image: photo('nampo'), source: 'travel', tags: ['문화', '로컬', '야경'], review: '파리에서 K-영화 보고 부산에 오고 싶었어요. BIFF 광장 바닥에서 배우들 손도장 찾는 재미가 있고, 언덕 하나 올라가면 부산타워라 짧게 돌기 좋아요. 해 지고 항구에 불 켜지는 건 꼭 보고 가세요 🎬', stops: [stop('leo-1','nampo','BIFF 광장',50,'가게 구경하고 손도장 찾다 보니 한 시간이 금방 갔어요.',['soup-twins']),stop('leo-2','yongdusan','부산타워',60,'전망대에서 항구에 불이 하나씩 켜지는 걸 기다렸어요. 해 질 무렵에 올라가세요.',['cafe-discount'])] },
  { id: 'soyeon-gijang', title: '엄마랑 기장 1박, 바다만 보다 왔어요', subtitle: '해동용궁사 → 아난티 → 송정', author: '소연', avatar: '/assets/avatars/soyeon.svg', nation: '🇰🇷', duration: '1박 2일', image: photo('gijang'), source: 'travel', tags: ['기장', '휴식', '스테이'], review: '엄마 생신이라 기장에서 1박 했어요. 이동은 최대한 줄이고 바다 근처에만 있었는데, 엄마가 숙소 앞 해안길이 제일 좋았대요. 다음 날 아침 송정까지 들렀다 오니 딱 알맞았어요 🌊', stops: [stop('soyeon-1','gijang','해동용궁사',70,'계단 내려가면 바다 바로 옆에 절이 있어요. 엄마 사진 여기서 제일 많이 찍었어요.'),stop('soyeon-2','ananti','아난티 코브',120,'체크인하고 해안 산책길을 천천히 걸었어요. 저녁엔 그냥 객실에서 바다만 봤어요.',['ananti-stay']),stop('soyeon-3','songjeong','송정해수욕장',60,'체크아웃하고 송정에서 브런치. 서울 가기 전에 마지막 바다 충전했어요.',['cafe-sunset'])] },
  { id: 'jun-songjeong', title: '〈하늘바라기〉 듣고 송정에서 해운대까지', subtitle: '송정 → 해운대 · 주말 하루', followed: 'eunji-sky', author: '준', avatar: '/assets/avatars/jun.svg', nation: '🇰🇷', duration: '4시간', image: photo('songjeong'), source: 'travel', tags: ['주말', '바다', '사진'], review: '정은지 〈하늘바라기〉 뮤비에 나온 송정 바다가 궁금해서 갔어요. 아침 송정은 잔잔하고 저녁 해운대는 완전 활기차서, 하루에 바다 두 개를 본 느낌이에요. 주말엔 이동 시간 넉넉하게 잡으세요 🎧', stops: [stop('jun-1','songjeong','송정해수욕장',75,'뮤비 장면 떠올리면서 파도 사진만 백 장 찍었어요.'),stop('jun-2','haeundae','해운대 해변',75,'저녁 해운대는 버스킹도 하고 사람이 많아서 분위기가 완전 달라요.',['milmyeon']),stop('jun-3','paradise','해운대 야경',45,'해변 불빛 보면서 하루 마무리. 다음엔 달맞이길도 걸어 볼래요.')] },
];

// Buust's own courses reuse a traveller's stops but speak as a guide, not a diary.
const guideNotes: Record<string, string> = {
  'yuna-1': '해가 지기 전 백사장에서 광안대교 전체를 한 장에 담아요.',
  'yuna-2': '민락 쪽으로 걸으며 다리가 조금씩 겹쳐 보이는 각도를 찾아보세요.',
  'yuna-3': '물가에 앉아 다리 조명이 물결에 번지는 순간을 기다려요.',
  'leo-1': '가게를 구경하며 영화의 거리를 천천히 걸어요.',
  'leo-2': '항구에 불이 켜지는 시간에 맞춰 전망대에 올라요.',
  'soyeon-1': '바다를 배경으로 사찰을 담아요.',
  'soyeon-2': '체크인 후 해안 산책길을 걸어요.',
  'soyeon-3': '다음 날 아침은 송정에서 여유롭게 보내요.',
};
const asGuide = (route: Itinerary) => ({ followed: undefined, stops: route.stops.map(item => ({ ...item, note: guideNotes[item.id] ?? item.note })) });

export const foodCourses = makeFoodCourses(places);
export const courses: Itinerary[] = [
  ...foodCourses,
  ...celebrityCourses,
  { ...travelRoutes[2], followed: undefined, id: 'purple-busan', title: '정국 감성, 부산 한 바퀴', subtitle: '부산을 담는 팬 여행 · 기획 예시', author: 'Buust', avatar: 'B', nation: '🇰🇷', source: 'course', tags: ['팬 여행', '사진', '기획 예시'], review: '부산의 골목과 바다를 연결한 팬 여행 기획 예시입니다. 실제 아티스트 방문·촬영을 검증한 공식 코스는 아닙니다.', stops: [stop('purple-1','gamcheon','감천의 컬러 골목',60,'파스텔 지붕과 좁은 골목 사이에서 나만의 사진을 남겨요.'),stop('purple-2','yongdusan','부산타워 전망',45,'항구와 도시가 겹치는 부산의 풍경을 담아요.',['cafe-discount']),stop('purple-3','gwangalli','광안리 야경',60,'불빛이 켜진 광안대교를 배경으로 여정을 마무리해요.',['cafe-wave'])] },
  { ...travelRoutes[0], ...asGuide(travelRoutes[0]), id: 'blue-hour', title: '광안리의 블루 아워', subtitle: '노을부터 야경까지, 가장 예쁜 3시간', author: 'Buust', avatar: 'B', source: 'course', tags: ['야경', '추천', '3시간'], review: '광안리의 노을과 다리의 조명을 한 번에 만나는 코스. 식사·이동 시간을 포함한 3시간 예시 일정입니다.' },
  { ...travelRoutes[4], ...asGuide(travelRoutes[4]), id: 'ocean-stay', title: '바다 곁에 머무는 하루', subtitle: '기장 오션뷰 스테이 · 1박 2일', author: 'Buust', avatar: 'B', source: 'course', tags: ['스테이', '휴식', '기장'], review: '기장 해안에서 산책과 휴식을 함께 즐기는 1박 2일 기획 코스입니다.' },
  { ...travelRoutes[3], ...asGuide(travelRoutes[3]), id: 'taste-busan', title: '부산 한 입, 골목 한 걸음', subtitle: '남포동의 맛과 전망을 연결한 코스', author: 'Buust', avatar: 'B', source: 'course', tags: ['미식', '로컬', '남포동'], review: '작은 간식부터 든든한 한 끼까지. 골목을 걷고 부산타워에서 잠시 쉬어가는 미식 코스입니다.' },
];

export const aiRoute: Itinerary = {
  ...travelRoutes[0], followed: undefined, id: 'ai-gwangalli', title: '광안리 3시간 코스', subtitle: '식사·이동 60분 포함 · AI 추천 데모', author: 'Buust AI', avatar: '✦', source: 'ai', tags: ['바다', '노을', '간편 결제'], review: '광안리의 바다와 민락의 노을을 연결했어요. 각 일정 아래에서 식당과 카페를 바꿔 나만의 코스를 완성하세요.', stops: [stop('ai-1','gwangalli','광안리 해변 산책',45,'광안대교가 한눈에 들어오는 해변을 따라 걸어요.'),stop('ai-2','breakwater','광안대교 포토스팟',30,'민락 쪽에서 다리가 겹쳐 보이는 각도를 찾아요.',['soup-twins']),stop('ai-3','minrak','민락수변공원',45,'물가에 앉아 다리의 불빛과 커피 한 잔을 즐겨요.',['cafe-wave'])],
};

export function findProduct(id: string): Product | undefined { return products.find(product => product.id === id); }
export function findPlace(id: string): Place | undefined { return places.find(place => place.id === id); }
/** Discount a voucher gives, in %. A 할인권 is "NN% off at the shop" (read from its title or benefit);
 *  other vouchers are discounted by their price cut. */
export function discountPercent(product: Product): number {
  const stated = /(\d{1,2})\s*%/.exec(`${product.title} ${product.benefit}`);
  if (product.kind === '할인권' && stated) return Number(stated[1]);
  if (product.originalPrice > product.price) return Math.max(0, Math.round((1 - product.price / product.originalPrice) * 100));
  return stated ? Number(stated[1]) : 0;
}
export function formatSol(value: number): string { return Number.isFinite(value) ? (Math.round(value * 1000) / 1000).toFixed(3) : '0.000'; }
export function makeAiRoute(prompt: string): Itinerary {
  const clean = prompt.trim().slice(0, 160);
  const compact = normalizeName(clean);
  const foodTheme = /밀면/.test(compact.replaceAll('메밀면', '소바'))
    ? foodThemes.find(theme => theme.id === (/동래|연제/.test(compact) ? 'food-milmyeon-dongnae' : /역사|우암|대연/.test(compact) ? 'food-milmyeon-heritage' : 'food-milmyeon-seomyeon'))
    : foodThemes.find(theme => theme.theme && compact.includes(normalizeName(theme.theme)));
  const foodCourse = foodTheme && foodCourses.find(route => route.id === foodTheme.id);
  if (foodCourse) return { ...foodCourse, id: `ai-${foodCourse.id}`, author: 'Buust AI', source: 'ai', subtitle: '확인한 맛집 자료로 연결한 미식 코스 · AI 추천 데모', stops: foodCourse.stops.map(stop => ({ ...stop, productIds: [...stop.productIds] })) };
  const base = /해운대|송정|서핑/.test(clean) ? travelRoutes[1] : /남포|감천|중구|타워|문화|골목/.test(clean) ? travelRoutes[2] : /기장|아난티|용궁사|숙박|호텔/.test(clean) ? travelRoutes[4] : aiRoute;
  const title = base === aiRoute ? aiRoute.title : base.id === 'haru-haeundae' ? '해운대·송정 바다 코스' : base.id === 'minji-gamcheon' ? '감천·남포동 골목 코스' : '기장 오션뷰 스테이';
  return { ...base, id: `ai-${base.id.replace('ai-', '')}`, title, subtitle: '요청을 바탕으로 고른 예시 일정 · AI 추천 데모', author: 'Buust AI', avatar: '✦', source: 'ai', review: clean ? `“${clean}”에 어울리는 예시 코스예요. 방문지와 식당·카페를 바꿔 자유롭게 완성해보세요.` : aiRoute.review, stops: base.stops.map(item => ({ ...item, productIds: [...item.productIds] })) };
}
