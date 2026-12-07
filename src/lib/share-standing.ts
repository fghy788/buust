import { flagImage, nationForProfile, type MapNation } from './map-nations';
import { nationSummary } from './occupation';

/**
 * Round 16: the nation line on the share card and share image,
 * "🇯🇵 Yuki · 일본 대표로 부산 5곳 · 일본 현재 2위".
 * The rank is the Busan-wide visitor standing (occupationStandings, demo);
 * places is how many stops the shared route walked for that nation.
 * Everything that shows this line reads it from here, so the number source
 * can change (for example to live check-ins) in one place.
 */
export type ShareStanding = {
  nation: MapNation;
  flag: string;
  flagSrc?: string;
  /** Traveller name on the card. */
  name: string;
  /** Places walked on this route, counted for the nation. */
  places: number;
  /** Busan-wide rank of the nation (demo). */
  rank: number;
  /** Districts the nation holds (demo). */
  districts: number;
  /** "일본 대표로 부산 5곳 · 일본 현재 2위" without the flag and name. */
  line: string;
};

export function shareStanding(profile: { name: string; nation: string }, places: number): ShareStanding {
  const nation = nationForProfile(profile.nation);
  const summary = nationSummary(nation);
  const name = profile.name.trim() || '여행자';
  return {
    nation, flag: nation.flag, flagSrc: flagImage(nation), name, places, rank: summary.rank, districts: summary.districts,
    line: `${nation.label} 대표로 부산 ${places}곳 · ${nation.label} 현재 ${summary.rank}위`,
  };
}
