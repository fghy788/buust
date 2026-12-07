import { getMapNation, mapDemoNations, nationByCode, territoryOf, type MapNation } from './map-nations';
import { isFeaturedMapPlace, mapAttractions } from './map-places';
import type { Place } from './types';

/**
 * Landmark occupation (demo). Every visit and voucher NFT used at a landmark
 * adds to the traveller's nation. The nation with the most cumulative visitors
 * occupies the landmark (and, summed up, the district). Travellers from the
 * occupying nation get a limited discount NFT there: that is the reward.
 * Presentation fixtures only: these are not real visitor or sales statistics.
 */
export type NationVisitors = { nation: MapNation; visitors: number };
export type Occupation = {
  /** Most cumulative visitors: the occupier. */
  nation: MapNation;
  /** Every demo nation's cumulative visitors, most first. */
  visitors: NationVisitors[];
  total: number;
  lead: number;
  challenger: NationVisitors;
  /** Visitors between first and second place. */
  gap: number;
  /** Discount on the limited NFT for the occupier's travellers, in %. */
  discount: number;
  supply: number;
  minted: number;
  remaining: number;
};

function hash(id: string) {
  let value = 2166136261;
  for (const character of id) value = Math.imul(value ^ character.codePointAt(0)!, 16777619);
  return value >>> 0;
}

// Which nation's travellers favour each district (demo). Chosen so the
// territory map reads as a contest between several nations.
const districtLean: Record<string, string> = {
  강서구: 'KR', 북구: 'KR', 금정구: 'KR', 연제구: 'KR',
  사상구: 'US', 동래구: 'US', 동구: 'US', 해운대구: 'US',
  부산진구: 'JP', 중구: 'JP', 서구: 'JP', 수영구: 'JP', 기장군: 'JP',
  영도구: 'AU', 남구: 'AU', 사하구: 'TW',
};

const cache = new Map<string, Occupation>();
export function getOccupation(place: Place): Occupation {
  const cached = cache.get(place.id);
  if (cached) return cached;
  const occupier = getMapNation(place);
  const h = hash(`visit:${place.id}`);
  const featured = isFeaturedMapPlace(place);
  const total = featured ? 1800 + h % 4200 : 140 + h % 900;
  const nations = mapDemoNations.some(nation => nation.code === occupier.code) ? [...mapDemoNations] : [...mapDemoNations, occupier];
  // Round 11: the neighbouring nation across the border is the one chasing, and
  // the closer a place sits to that border the thinner the lead.
  const territory = territoryOf(place);
  const lean = territory?.rival.code ?? districtLean[place.district];
  // Round 14: small nations bring fewer travellers, except where they hold the spot.
  const weights = nations.map((nation, index) => (2 + ((h >>> ((index * 4 + 3) % 28)) % 9) + (nation.code === lean ? 7 : 0)) * (nation.minor ? .22 : 1));
  const leader = nations.findIndex(nation => nation.code === occupier.code);
  const others = weights.filter((_, index) => index !== leader);
  weights[leader] = Math.max(...others) + 1 + Math.round((territory?.hold ?? .5) * 7) + (h >>> 27) % 3;
  const sum = weights.reduce((a, b) => a + b, 0);
  const visitors = nations.map((nation, index) => ({ nation, visitors: Math.round(total * weights[index] / sum) }))
    .sort((a, b) => b.visitors - a.visitors || a.nation.code.localeCompare(b.nation.code));
  const discount = [10, 15, 20, 25, 30][h % 5];
  const supply = [100, 150, 200, 300][(h >>> 3) % 4];
  const minted = Math.round(supply * (.22 + ((h >>> 6) % 60) / 100));
  const result: Occupation = {
    nation: visitors[0].nation, visitors, total: visitors.reduce((a, b) => a + b.visitors, 0),
    lead: visitors[0].visitors, challenger: visitors[1], gap: visitors[0].visitors - visitors[1].visitors,
    discount, supply, minted, remaining: supply - minted,
  };
  cache.set(place.id, result);
  return result;
}

const placeById = new Map(mapAttractions.map(place => [place.id, place]));
/** Occupation for any place id the map knows (shop landmarks use the place id). */
export function getOccupationById(id: string): Occupation | undefined {
  const place = placeById.get(id);
  return place ? getOccupation(place) : undefined;
}

function sumVisitors(places: Place[]): NationVisitors[] {
  const totals = new Map<string, NationVisitors>();
  for (const place of places) for (const item of getOccupation(place).visitors) {
    const current = totals.get(item.nation.code) || { nation: item.nation, visitors: 0 };
    current.visitors += item.visitors;
    totals.set(item.nation.code, current);
  }
  return [...totals.values()].sort((a, b) => b.visitors - a.visitors || a.nation.code.localeCompare(b.nation.code));
}

export type DistrictOccupation = { district: string; nation: MapNation; visitors: NationVisitors[]; total: number; landmarks: number };
/** District territory: the nation with the most visitors across its places. */
export const districtOccupation: DistrictOccupation[] = (() => {
  const byDistrict = new Map<string, Place[]>();
  for (const place of mapAttractions) {
    if (!place.district || !districtLean[place.district]) continue;
    byDistrict.set(place.district, [...(byDistrict.get(place.district) || []), place]);
  }
  return Object.keys(districtLean).map(district => {
    const places = byDistrict.get(district) || [];
    const visitors = places.length ? sumVisitors(places) : [{ nation: nationByCode(districtLean[district])!, visitors: 0 }];
    return {
      district, nation: visitors[0].nation, visitors, total: visitors.reduce((a, b) => a + b.visitors, 0),
      landmarks: places.filter(isFeaturedMapPlace).length,
    };
  });
})();
export const districtLeader = (district: string) => districtOccupation.find(item => item.district === district);

export type OccupationStanding = NationVisitors & { share: number; districts: number; landmarks: number };
/** Cumulative visitors per nation across Busan, most first. */
export const occupationStandings: OccupationStanding[] = (() => {
  const totals = sumVisitors(mapAttractions);
  const all = totals.reduce((a, b) => a + b.visitors, 0) || 1;
  const featured = mapAttractions.filter(isFeaturedMapPlace);
  return totals.map(item => ({
    ...item, share: item.visitors / all,
    districts: districtOccupation.filter(district => district.nation.code === item.nation.code).length,
    landmarks: featured.filter(place => getOccupation(place).nation.code === item.nation.code).length,
  }));
})();
export const totalVisitors = occupationStandings.reduce((a, b) => a + b.visitors, 0);

/** Share of all visitors in whole percent. */
export const sharePercent = (visitors: number, total: number) => total ? Math.round(visitors / total * 100) : 0;

/** Korean particle after a word: 받침 → first form (이/을/은), none → second (가/를/는). */
export function josa(word: string, withFinal: string, withoutFinal: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return `${word}${code >= 0 && code <= 11171 && code % 28 ? withFinal : withoutFinal}`;
}

/** The same landmark after the traveller's own check-in (one visit for their nation). */
export function withCheckin(occupation: Occupation, nation: MapNation, added: number): Occupation {
  if (!added) return occupation;
  const visitors = occupation.visitors.map(item => item.nation.code === nation.code ? { ...item, visitors: item.visitors + added } : item);
  if (!visitors.some(item => item.nation.code === nation.code)) visitors.push({ nation, visitors: added });
  visitors.sort((a, b) => b.visitors - a.visitors || a.nation.code.localeCompare(b.nation.code));
  return { ...occupation, nation: visitors[0].nation, visitors, total: occupation.total + added,
    lead: visitors[0].visitors, challenger: visitors[1], gap: visitors[0].visitors - visitors[1].visitors };
}

/** Where a nation stands at one landmark. margin: lead over second place when
 * leading, otherwise the visits still needed to take first place. */
export type NationStanding = { nation: MapNation; rank: number; visitors: number; share: number; leading: boolean; margin: number };
export function standingAt(occupation: Occupation, nation: MapNation): NationStanding {
  const index = occupation.visitors.findIndex(item => item.nation.code === nation.code);
  const visitors = index < 0 ? 0 : occupation.visitors[index].visitors;
  const leading = index === 0;
  return { nation, rank: index < 0 ? occupation.visitors.length + 1 : index + 1, visitors, share: sharePercent(visitors, occupation.total), leading,
    margin: leading ? occupation.gap : occupation.lead - visitors + 1 };
}

/** A nation's place in the Busan-wide land grab. */
export function nationSummary(nation: MapNation) {
  const index = occupationStandings.findIndex(item => item.nation.code === nation.code);
  const item = occupationStandings[index];
  return { rank: index + 1, visitors: item?.visitors ?? 0, share: Math.round((item?.share ?? 0) * 100), districts: item?.districts ?? 0, landmarks: item?.landmarks ?? 0 };
}

/** What first place earns a nation right now, and the landmark it is closest
 * to taking next (demo): shown on the map's main card. */
export function nationPerks(nation: MapNation) {
  const featured = mapAttractions.filter(isFeaturedMapPlace).map(place => ({ place, occupation: getOccupation(place) }));
  const held = featured.filter(item => item.occupation.nation.code === nation.code);
  const next = featured.filter(item => item.occupation.nation.code !== nation.code)
    .map(item => ({ ...item, standing: standingAt(item.occupation, nation) }))
    .sort((a, b) => a.standing.margin - b.standing.margin)[0];
  return { held: held.length, maxDiscount: held.reduce((max, item) => Math.max(max, item.occupation.discount), 0), next };
}

/** Battlegrounds: illustrated landmarks where second place is closest, relative to the crowd. */
export const battlegrounds: { place: Place; occupation: Occupation }[] = mapAttractions.filter(isFeaturedMapPlace)
  .map(place => ({ place, occupation: getOccupation(place) }))
  .sort((a, b) => a.occupation.gap / a.occupation.total - b.occupation.gap / b.occupation.total)
  .slice(0, 4);

/** Territory news for the live ticker (demo narration of the fixture data). */
export type TerritoryEvent = { id: string; nation: MapNation; when: string; text: string; kind: 'chase' | 'hold' };
export const territoryFeed: TerritoryEvent[] = (() => {
  const when = ['방금', '2분 전', '6분 전', '11분 전', '18분 전', '25분 전', '32분 전', '41분 전'];
  const chases = battlegrounds.map(({ place, occupation }) => ({
    id: `chase-${place.id}`, nation: occupation.challenger.nation, kind: 'chase' as const,
    text: `${josa(occupation.challenger.nation.label, '이', '가')} ${place.name}에서 ${josa(occupation.nation.label, '을', '를')} ${occupation.gap.toLocaleString('ko-KR')}명 차이로 추격 중`,
  }));
  const holds = [...districtOccupation].filter(item => item.total)
    .map(item => ({ item, share: sharePercent(item.visitors[0].visitors, item.total) }))
    .sort((a, b) => b.share - a.share).slice(0, 4)
    .map(({ item, share }) => ({
      id: `hold-${item.district}`, nation: item.nation, kind: 'hold' as const,
      text: `${josa(item.nation.label, '이', '가')} ${josa(item.district, '을', '를')} 차지했어요 · 방문 ${share}%`,
    }));
  const events: Omit<TerritoryEvent, 'when'>[] = [];
  for (let i = 0; i < Math.max(chases.length, holds.length); i++) {
    if (chases[i]) events.push(chases[i]);
    if (holds[i]) events.push(holds[i]);
  }
  return events.map((event, index) => ({ ...event, when: when[index] ?? `${index * 7}분 전` }));
})();

/** 31,240 → "3.1만", 4,820 → "4,820". */
export function formatVisitors(value: number) {
  if (value >= 10000) return `${(value / 10000).toFixed(value >= 100000 ? 0 : 1).replace(/\.0$/, '')}만`;
  return value.toLocaleString('ko-KR');
}
