import { findPlace } from './data';
import { flagImage, nationForProfile, type MapNation } from './map-nations';
import { nationDepth } from './nation-depth';
import { nationSummary } from './occupation';

/**
 * Round 16: the nation line on the share card and share image,
 * "🇯🇵 Yuki · 일본 대표로 부산 5곳 · 일본 깊이 순위 2위".
 * The rank is the same per-traveller depth ranking the map shows
 * (nation-depth.ts, demo), with the traveller's own check-ins counted;
 * places is how many stops the shared route walked for that nation.
 * Everything that shows this line reads it from here, so the number source
 * changes in one place.
 */
export type ShareStanding = {
  nation: MapNation;
  flag: string;
  flagSrc?: string;
  /** Traveller name on the card. */
  name: string;
  /** Places walked on this route, counted for the nation. */
  places: number;
  /** Nation's rank by places walked per traveller (demo). */
  rank: number;
  /** Places per traveller, one decimal ("4.1"). */
  depth: string;
  /** Districts the nation holds (demo). */
  districts: number;
  /** "일본 대표로 부산 5곳 · 일본 깊이 순위 2위" without the flag and name. */
  line: string;
};

export function shareStanding(profile: { name: string; nation: string }, places: number, checkins: string[] = []): ShareStanding {
  const nation = nationForProfile(profile.nation);
  const depth = nationDepth(nation.code, { code: nation.code, places: checkins.flatMap(id => findPlace(id) ?? []) });
  const name = profile.name.trim() || '여행자';
  return {
    nation, flag: nation.flag, flagSrc: flagImage(nation), name, places, rank: depth.rank, depth: depth.label, districts: nationSummary(nation).districts,
    line: `${nation.label} 대표로 부산 ${places}곳 · ${nation.label} 깊이 순위 ${depth.rank}위`,
  };
}
