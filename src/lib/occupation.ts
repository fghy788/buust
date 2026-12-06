import { getMapNation, mapDemoNations, nationByCode, type MapNation } from './map-nations';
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
  const lean = districtLean[place.district];
  const weights = nations.map((nation, index) => 2 + ((h >>> ((index * 4 + 3) % 28)) % 9) + (nation.code === lean ? 6 : 0));
  const leader = nations.findIndex(nation => nation.code === occupier.code);
  weights[leader] = Math.max(...weights) + 3 + (h >>> 27) % 5;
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

/** 31,240 → "3.1만", 4,820 → "4,820". */
export function formatVisitors(value: number) {
  if (value >= 10000) return `${(value / 10000).toFixed(value >= 100000 ? 0 : 1).replace(/\.0$/, '')}만`;
  return value.toLocaleString('ko-KR');
}
