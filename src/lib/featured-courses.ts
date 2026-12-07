/**
 * Round 12: the few courses most Busan trips follow, drawn on the home map
 * instead of a web of every place. Round 13: five themed courses (야경, 섬 투어,
 * 노을, 해돋이, 생태공원), each in its own colour, with what makes it worth the
 * trip for the course card. The stops are real map places; the picks, times and
 * stays are demo content, easy to swap.
 */
export type FeaturedCourse = {
  id: string;
  letter: string;
  /** Theme name, shown on the map tag and the course card. */
  title: string;
  /** Where it runs, first stop to last. */
  area: string;
  /** Short line under the title on the place card. */
  theme: string;
  /** Line colour on the map and the course card accent. */
  color: string;
  /** How long it takes: 반나절 or 하루, and hours. */
  days: string;
  hours: number;
  /** When to set off. */
  best: string;
  /** What makes it pretty, one sentence. */
  pitch: string;
  /** Its strong points, three short chips. */
  highlights: string[];
  image: string;
  /** Photo strip on the course card: [map place id, photo]. */
  shots: [string, string][];
  /** Map place ids, in walking order. */
  stops: string[];
  /** Where the name tag sits on the map (map x/y), clear of the landmark art. */
  tag: { x: number; y: number };
  /** A stay on the course when the shop has no partner hotel there (demo). */
  stay?: { name: string; detail: string; off: number; image: string };
};

const photo = (file: string) => `/assets/photos/places/${file}`;

export const FEATURED_COURSES: FeaturedCourse[] = [
  {
    id: 'featured-a', letter: 'A', title: '야경 코스', area: '오륙도 → 해운대', theme: '광안대교 불빛과 마린시티', color: '#5b3cc4',
    days: '반나절', hours: 5, best: '오후 4시 출발', image: photo('gwangalli.jpg'),
    pitch: '해 질 녘 오륙도에서 출발해 광안대교 불빛을 따라 걷고, 마린시티 야경으로 하루를 닫아요.',
    highlights: ['광안대교 불빛', '바닷길 평지 산책', '늦게까지 여는 맛집'],
    shots: [['vb-place-278', photo('oryukdo.webp')], ['gwangalli', photo('gwangalli.jpg')], ['minrak', '/assets/photos/gallery/gwangalli/02.webp'], ['haeundae', photo('haeundae.jpg')]],
    stops: ['vb-place-278', 'gwangalli', 'minrak', 'vb-place-2274', 'haeundae'], tag: { x: 466, y: 340 },
  },
  {
    id: 'featured-b', letter: 'B', title: '섬 투어 코스', area: '부산역 → 영도 태종대', theme: '원도심 시장에서 영도 바다 마을까지', color: '#1f7ed6',
    days: '하루', hours: 7, best: '오전 10시 출발', image: photo('huinnyeoul.webp'),
    pitch: '원도심 시장 골목을 지나 다리 하나 건너면 섬, 영도예요. 바다 위 마을과 절벽 등대까지 이어져요.',
    highlights: ['영도대교 도개 다리', '흰여울 바다 마을', '태종대 절벽 등대'],
    shots: [['yongdusan', photo('yongdusan.webp')], ['nampo', photo('nampo.jpg')], ['vb-place-255', photo('huinnyeoul.webp')], ['vb-place-258', photo('taejongdae.webp')]],
    stops: ['station', 'yongdusan', 'nampo', 'vb-place-369', 'vb-place-255', 'vb-place-258'], tag: { x: 330, y: 528 },
    stay: { name: '흰여울 바다 앞 스테이', detail: '오션뷰 1박', off: 15, image: photo('huinnyeoul.webp') },
  },
  {
    id: 'featured-c', letter: 'C', title: '노을 코스', area: '송도 → 다대포', theme: '파스텔 마을과 다대포 노을', color: '#f2642e',
    days: '반나절', hours: 5, best: '오후 2시 출발', image: photo('dadaepo.jpg'),
    pitch: '바다 위 구름다리와 파스텔빛 감천 골목을 지나, 다대포 모래밭에 지는 해로 끝나요.',
    highlights: ['감천 파스텔 골목', '부네치아 포구', '다대포 노을'],
    shots: [['vb-place-833', photo('songdobridge.webp')], ['gamcheon', photo('gamcheon.jpg')], ['vb-place-333', photo('jangnim.webp')], ['dadaepo', photo('dadaepo.jpg')]],
    stops: ['vb-place-833', 'gamcheon', 'vb-place-333', 'dadaepo'], tag: { x: 132, y: 532 },
    stay: { name: '다대포 선셋 스테이', detail: '노을 뷰 1박', off: 15, image: photo('dadaepo.jpg') },
  },
  {
    id: 'featured-d', letter: 'D', title: '해돋이 코스', area: '기장 → 송정', theme: '바다 위 절과 아침 해', color: '#d9367f',
    days: '반나절', hours: 5, best: '새벽 6시 출발', image: photo('gijang.jpg'),
    pitch: '바다 위 절 해동용궁사와 오랑대 바위에서 아침 해를 맞고, 송정 해변으로 내려와 쉬어요.',
    highlights: ['바다 위 사찰', '오랑대 해돋이', '기장 대게 시장'],
    shots: [['vb-place-290', photo('orangdae.webp')], ['gijang', photo('gijang.jpg')], ['gijangmarket', photo('gijangmarket.jpg')], ['songjeong', photo('songjeong.jpg')]],
    stops: ['gijangmarket', 'vb-place-290', 'gijang', 'songjeong'], tag: { x: 496, y: 166 },
  },
  {
    id: 'featured-e', letter: 'E', title: '생태공원 코스', area: '화명 → 삼락', theme: '낙동강 따라 초록길', color: '#2f9b55',
    days: '하루', hours: 6, best: '오전 출발 · 자전거 추천', image: photo('daejeo.webp'),
    pitch: '낙동강을 따라 수목원과 생태공원 세 곳을 이어요. 갈대숲과 꽃길을 자전거로 달리는 초록 코스예요.',
    highlights: ['낙동강 자전거길', '대저 유채꽃밭', '삼락 갈대숲'],
    shots: [['vb-place-457', photo('hwamyeongarb.webp')], ['hwamyeong', photo('hwamyeongpark.webp')], ['vb-place-1673', photo('daejeo.webp')], ['vb-place-325', photo('samnak.webp')]],
    stops: ['vb-place-457', 'hwamyeong', 'vb-place-1673', 'vb-place-325'], tag: { x: 124, y: 294 },
    stay: { name: '삼락 강변 캠핑장', detail: '오토캠핑 1박', off: 20, image: photo('samnak.webp') },
  },
];

export const featuredCourse = (id: string) => FEATURED_COURSES.find(course => course.id === id);
