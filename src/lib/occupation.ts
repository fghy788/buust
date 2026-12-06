import { getMapNation, mapDemoNations, type MapNation } from './map-nations';
import { isFeaturedMapPlace, mapAttractions } from './map-places';
import type { Place } from './types';

/**
 * Landmark occupation (demo). Travellers earn points for their nation when they
 * buy and use voucher NFTs at a landmark. The nation in first place occupies it,
 * and an occupied landmark mints a limited run of discount NFTs.
 * Presentation fixtures only: these are not real visitor or sales statistics.
 */
export type Occupation = {
  nation: MapNation;
  /** Discount on the limited NFT minted while the landmark is occupied, in %. */
  discount: number;
  supply: number;
  minted: number;
  remaining: number;
  /** Second-place nation and its point gap, for the "contested" feel. */
  challenger: MapNation;
  gap: number;
};
type OccupiedPlace = Pick<Place, 'id' | 'nation'>;

function hash(id: string) {
  let value = 2166136261;
  for (const character of id) value = Math.imul(value ^ character.codePointAt(0)!, 16777619);
  return value >>> 0;
}

export function getOccupation(place: OccupiedPlace): Occupation {
  const nation = getMapNation(place);
  const h = hash(`occupy:${place.id}`);
  const discount = [10, 15, 20, 25, 30][h % 5];
  const supply = [100, 150, 200, 300][(h >>> 3) % 4];
  const minted = Math.round(supply * (.22 + ((h >>> 6) % 60) / 100));
  const others = mapDemoNations.filter(item => item.code !== nation.code);
  const challenger = others[(h >>> 12) % others.length] || nation;
  return { nation, discount, supply, minted, remaining: supply - minted, challenger, gap: 2 + (h >>> 17) % 14 };
}

const placeById = new Map(mapAttractions.map(place => [place.id, place]));
/** Occupation for any place id the map knows (shop landmarks use the place id). */
export function getOccupationById(id: string): Occupation | undefined {
  const place = placeById.get(id);
  return place ? getOccupation(place) : undefined;
}

export type OccupationStanding = { nation: MapNation; landmarks: number; share: number };
/** How many illustrated landmarks each nation holds, highest first. */
export const occupationStandings: OccupationStanding[] = (() => {
  const landmarks = mapAttractions.filter(isFeaturedMapPlace);
  const counts = new Map<string, OccupationStanding>();
  for (const place of landmarks) {
    const nation = getMapNation(place);
    const current = counts.get(nation.code) || { nation, landmarks: 0, share: 0 };
    current.landmarks++;
    counts.set(nation.code, current);
  }
  return [...counts.values()]
    .map(item => ({ ...item, share: landmarks.length ? item.landmarks / landmarks.length : 0 }))
    .sort((a, b) => b.landmarks - a.landmarks || a.nation.code.localeCompare(b.nation.code));
})();
