import { mapDemoNations, type MapNation } from './map-nations';
import { mapAttractions } from './map-places';
import { formatVisitors, getOccupation, josa } from './occupation';
import type { Itinerary, Place } from './types';

/**
 * Round 14: "싱가포르 사람들이 좋아하는 관광지 TOP 10" in the AI box. The demo's
 * visit records already say which places each nation's travellers go to, so
 * the answer is the places that nation visits most (weighted by how much of
 * the place it fills), joined nearest-first into a one-day route.
 * Presentation fixtures only: not real visitor statistics.
 */
const ENGLISH: Record<string, string[]> = {
  KR: ['korean', 'korea'], JP: ['japanese', 'japan'], US: ['american', 'usa', 'united states'], TW: ['taiwanese', 'taiwan'],
  AU: ['australian', 'australia'], SG: ['singaporean', 'singapore'], CN: ['chinese', 'china'], KZ: ['kazakh', 'kazakhstan'],
  VN: ['vietnamese', 'vietnam'], TH: ['thai', 'thailand'], FR: ['french', 'france'], PT: ['portuguese', 'portugal'],
};
const KOREAN_EXTRA: Record<string, string[]> = { KR: ['한국'], US: ['미국'], AU: ['호주'] };
const INTENT = /좋아|인기|탑|top|순위|베스트|best|많이\s*(가|찾|방문|다니|오)|핫플|명소|관광지|추천|favorite|popular/i;

function nationIn(prompt: string): MapNation | undefined {
  const lower = prompt.toLowerCase();
  return mapDemoNations.find(nation => {
    const words = [nation.label, ...(KOREAN_EXTRA[nation.code] ?? [])];
    // 중국집 or 중국 요리 is food, not Chinese travellers.
    if (words.some(word => new RegExp(`${word}(?!\\s*(집|요리|음식|식당))`).test(prompt))) return true;
    return (ENGLISH[nation.code] ?? []).some(word => new RegExp(`\\b${word}\\b`).test(lower));
  });
}

function countIn(prompt: string) {
  const match = /(?:탑|top|베스트|best)\s*(\d{1,2})|(\d{1,2})\s*(?:곳|개|선|위)/i.exec(prompt);
  const value = Number(match?.[1] ?? match?.[2] ?? 10);
  return Math.min(10, Math.max(3, value || 10));
}

/** Nearest place first, from the most-loved one, so the list walks as a route. */
function walkingOrder(picks: Place[]) {
  const left = [...picks], order: Place[] = [];
  let at = left.shift();
  while (at) {
    order.push(at);
    const from = at;
    left.sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y));
    at = left.shift();
  }
  return order;
}

export function nationTopRoute(prompt: string): Itinerary | undefined {
  const clean = prompt.trim().slice(0, 160);
  const nation = nationIn(clean);
  if (!nation || !INTENT.test(clean)) return undefined;
  const count = countIn(clean);
  const ranked = mapAttractions.map(place => {
    const occupation = getOccupation(place);
    const visitors = occupation.visitors.find(item => item.nation.code === nation.code)?.visitors ?? 0;
    const share = occupation.total ? visitors / occupation.total : 0;
    return { place, visitors, score: visitors * (.5 + share), occupation };
  }).filter(item => item.visitors > 0).sort((a, b) => b.score - a.score).slice(0, count);
  if (ranked.length < 2) return undefined;
  const rankOf = new Map(ranked.map((item, index) => [item.place.id, { ...item, rank: index + 1 }]));
  const held = ranked.filter(item => item.occupation.nation.code === nation.code);
  const top = ranked.slice(0, 3).map(item => item.place.name).join(', ');
  const stops = walkingOrder(ranked.map(item => item.place)).map((place, index) => {
    const item = rankOf.get(place.id)!;
    const lead = item.occupation.nation.code === nation.code;
    const line = `${nation.label} 여행자 인기 ${item.rank}위 · 방문 ${formatVisitors(item.visitors)}명${lead ? ` · ${nation.label} 1위 명소라 ${item.occupation.discount}% 할인` : ''}`;
    return { id: `nation-${nation.code}-${index + 1}`, placeId: place.id, name: place.name, minutes: 45, note: place.description ? `${line}. ${place.description}` : line, productIds: [] };
  });
  const image = ranked.find(item => item.place.image.startsWith('/assets/photos/'))?.place.image ?? ranked[0].place.image;
  return {
    id: `ai-nation-${nation.code.toLowerCase()}-${count}`,
    title: `${nation.label} 여행자가 좋아하는 부산 TOP ${ranked.length}`,
    subtitle: `${nation.label} 여행자 방문 기록으로 고르고 가까운 순서로 이었어요 · AI 추천 데모`,
    author: 'Buust AI', avatar: '✦', nation: nation.flag,
    duration: `하루 · 약 ${Math.round(ranked.length * 45 / 60)}시간`,
    review: `${nation.label} 여행자가 가장 많이 찾은 명소 ${ranked.length}곳이에요. ${top} 순으로 인기가 많아요. ${held.length ? `이 중 ${held.length}곳은 ${josa(nation.label, '이', '가')} 방문 1위라 ${nation.label} 여행자에게 할인이 열려 있어요.` : ''}`.trim(),
    stops, tags: ['AI 추천', `${nation.label} 인기`, `TOP ${ranked.length}`], source: 'ai', image,
  };
}
