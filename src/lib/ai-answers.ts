/**
 * Round 20: ten Busan questions to try in the demo, and the answer the AI bar gives.
 * There is no language model behind it: nation questions read the visit records,
 * the demo questions below pick a prepared course by keyword, and anything else
 * falls back to the keyword rules in makeAiRoute.
 */
import { courses, findPlace, makeAiRoute } from './data';
import { FEATURED_COURSES } from './featured-courses';
import { nationTopRoute } from './nation-picks';
import { featuredRoute } from './place-routes';
import type { Itinerary, Stop } from './types';

/** Shown when the AI bar is tapped (map home) and as examples on the travel tab. */
export const AI_DEMO_QUESTIONS = [
  '광안리 3시간 코스 짜줘',
  '일본 사람들이 좋아하는 관광지 TOP 10',
  '부산에 일주일 있을 때 코스 추천해줘',
  '뉴진스 코스 짜줘',
  '아이유 밤편지 코스 짜줘',
  '돼지국밥 코스 짜줘',
  '부산 야경 코스 추천해줘',
  '노을 보기 좋은 코스 추천해줘',
  '부산 밀면 투어 짜줘',
  '해운대랑 송정 바다 코스 추천해줘',
];

/** A prepared course, handed over as the AI's answer (its own copy, editable). */
function asAi(route: Itinerary, review: string, extra: Partial<Itinerary> = {}): Itinerary {
  return {
    ...route, followed: undefined, id: `ai-${route.id.replace(/^ai-/, '')}`, author: 'Buust AI', avatar: '✦', source: 'ai', review, ...extra,
    stops: route.stops.map(stop => ({ ...stop, productIds: [...stop.productIds] })),
  };
}

function course(id: string, review: string, extra: Partial<Itinerary> = {}) {
  const route = courses.find(item => item.id === id);
  return route ? asAi(route, review, extra) : undefined;
}

function featured(letter: string) {
  const item = FEATURED_COURSES.find(course => course.letter === letter);
  const route = item && featuredRoute(item)?.itinerary;
  if (!item || !route) return undefined;
  const start = item.best.replace(/ 출발.*$/, '');
  return asAi(route, `${item.pitch} 출발은 ${start}쯤이 가장 좋아요.`, {
    title: `부산 ${item.title}`, subtitle: `${item.area} · AI 추천 데모`, tags: ['AI 추천 데모', item.title],
  });
}

/** Seven days, two or three places a day, one part of Busan each day. */
const WEEK: { theme: string; stops: [string, number, string][] }[] = [
  { theme: '원도심', stops: [
    ['station', 60, '부산역에 내려 짐을 맡기고 가볍게 출발해요.'],
    ['yongdusan', 90, '용두산공원 부산타워에 올라 항구와 도심을 한눈에 봐요.'],
    ['nampo', 120, '영화의 거리와 시장 골목에서 첫날 저녁을 먹어요.'],
  ] },
  { theme: '영도', stops: [
    ['vb-place-369', 40, '영도대교를 걸어서 건너 섬으로 들어가요.'],
    ['vb-place-255', 120, '흰여울문화마을 골목을 따라 바다 옆 절벽길을 걸어요.'],
    ['vb-place-258', 150, '태종대 해안 절경과 등대 풍경으로 하루를 닫아요.'],
  ] },
  { theme: '서쪽 노을', stops: [
    ['vb-place-833', 90, '송도 바다 위 구름다리를 건너며 오전 바다를 봐요.'],
    ['gamcheon', 120, '감천문화마을의 알록달록한 언덕 골목을 천천히 걸어요.'],
    ['dadaepo', 120, '다대포 넓은 백사장에서 해 지는 낙동강 하구를 봐요.'],
  ] },
  { theme: '낙동강', stops: [
    ['hwamyeong', 120, '화명생태공원에서 강바람을 맞으며 느리게 걸어요.'],
    ['vb-place-1673', 120, '대저생태공원 강변 산책로에서 계절 풍경을 봐요.'],
    ['vb-place-325', 120, '삼락생태공원에서 쉬어 가며 강변 노을을 기다려요.'],
  ] },
  { theme: '기장 해돋이', stops: [
    ['vb-place-290', 60, '오랑대공원 바위 해안에서 아침 해를 맞아요.'],
    ['gijang', 90, '바다 옆 절, 해동용궁사를 둘러봐요.'],
    ['songjeong', 150, '송정해수욕장에서 점심을 먹고 바닷가에서 쉬어요.'],
  ] },
  { theme: '해운대', stops: [
    ['haeundae', 180, '해운대 백사장과 해변 거리를 여유롭게 즐겨요.'],
    ['vb-place-2274', 90, '동백섬 산책로를 돌며 마린시티 야경을 기다려요.'],
  ] },
  { theme: '광안리 마무리', stops: [
    ['food-place-vb-food-204', 60, '마지막 날 점심은 돼지국밥 한 그릇으로 든든하게 먹어요.'],
    ['minrak', 90, '민락수변공원에서 광안대교를 정면으로 바라봐요.'],
    ['gwangalli', 120, '광안대교 불빛을 보며 부산 여행을 마무리해요.'],
  ] },
];

function week(): Itinerary {
  const stops: Stop[] = WEEK.flatMap((day, index) => day.stops.flatMap(([placeId, minutes, note], order) => {
    const place = findPlace(placeId);
    return place ? [{ id: `ai-week-${index + 1}-${order + 1}`, placeId: place.id, name: place.name, minutes, note: `${index + 1}일차 ${day.theme} · ${note}`, productIds: [] }] : [];
  }));
  return {
    id: 'ai-busan-week', title: '부산 일주일 코스', subtitle: '7일 · 하루 2~3곳 · 원도심에서 광안리까지 · AI 추천 데모',
    author: 'Buust AI', avatar: '✦', nation: '🌏', duration: '7일', source: 'ai', image: '/assets/photos/places/haeundae.jpg',
    tags: ['AI 추천 데모', '일주일', '7일'], stops,
    review: '일주일이면 하루에 한 동네씩 묶는 게 가장 편해요. 원도심과 영도로 시작해 서쪽 노을, 낙동강, 기장 해돋이, 해운대를 지나 마지막 날 광안리에서 마무리하도록 짰어요. 하루 2~3곳만 넣어 쉬는 시간을 남겨 두었어요.',
  };
}

/** Demo questions, matched by keyword. First match wins, so the specific ones come first. */
const ANSWERS: [RegExp, () => Itinerary | undefined][] = [
  [/일주일|1주일|한\s*주|(?<!\d)7일|칠일|week/i, week],
  [/뉴진스|newjeans/i, () => course('newjeanscode', '뉴진스 코스를 찾으셨네요. 사하구 시장에서 수영구 바다까지 도시철도와 도보로 이었어요.')],
  [/아이유|밤편지|\biu\b/i, () => course('iu-night', '아이유 〈밤편지〉 코스예요. 부산역에서 수정동까지, 노래 분위기에 어울리는 동구 골목을 도시철도와 도보로 이었어요.')],
  [/정국|방탄|bts/i, () => course('jk', '정국 팬 코스예요. 감천 골목을 걸어서 한 번에 돌 수 있게 이었어요.')],
  [/국밥/, () => course('food-gukbap-namgu', '돼지국밥은 남구 두 집으로 골랐어요. 사이에 부산박물관과 오륙도를 넣어 배를 꺼뜨리며 걷는 동선이에요.', { subtitle: '국밥 두 집 사이에 박물관과 바다 · AI 추천 데모' })],
  [/야경|밤바다|night\s*view/i, () => featured('A')],
  [/노을|일몰|석양|sunset/i, () => featured('C')],
  [/해돋이|일출|sunrise/i, () => featured('D')],
  [/영도|태종대|흰여울|섬\s*투어/, () => featured('B')],
  [/생태|낙동강|자전거/, () => featured('E')],
];

/** What the AI bar answers. */
export function answerFor(prompt: string): Itinerary {
  const clean = prompt.trim().slice(0, 160) || '광안리 3시간 코스';
  const nation = nationTopRoute(clean);
  if (nation) return nation;
  for (const [match, build] of ANSWERS) {
    if (!match.test(clean)) continue;
    const answer = build();
    if (answer) return answer;
  }
  return makeAiRoute(clean);
}
