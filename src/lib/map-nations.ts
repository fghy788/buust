import type { Place } from './types';

export type MapNation = { code: string; flag: string; label: string; demo: true };
type NationPlace = Pick<Place, 'id' | 'nation'>;

// Presentation fixtures only: these are not nationality or visitor statistics.
const demoNations: MapNation[] = [
  { code: 'JP', flag: '🇯🇵', label: '일본', demo: true },
  { code: 'US', flag: '🇺🇸', label: '미국', demo: true },
  { code: 'TW', flag: '🇹🇼', label: '대만', demo: true },
  { code: 'KR', flag: '🇰🇷', label: '대한민국', demo: true },
  { code: 'AU', flag: '🇦🇺', label: '호주', demo: true },
  { code: 'SG', flag: '🇸🇬', label: '싱가포르', demo: true },
];
const known = new Map(demoNations.map(nation => [nation.flag, nation]));
const countryNames = new Intl.DisplayNames(['ko'], { type: 'region' });

export function getMapNation(place: NationPlace): MapNation {
  const flag = place.nation.trim();
  const existing = known.get(flag);
  if (existing) return existing;
  if (/^[\u{1F1E6}-\u{1F1FF}]{2}$/u.test(flag)) {
    const code = [...flag].map(character => String.fromCharCode(character.codePointAt(0)! - 0x1f1a5)).join('');
    return { code, flag, label: countryNames.of(code) || code, demo: true };
  }
  let hash = 2166136261;
  for (const character of place.id) hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619);
  return demoNations[(hash >>> 0) % demoNations.length];
}

/** Deterministic representative flag for the demo places inside a map cluster. */
export function getClusterNation(places: NationPlace[]): MapNation {
  const counts = new Map<string, { nation: MapNation; count: number }>();
  for (const place of places) {
    const nation = getMapNation(place);
    const current = counts.get(nation.code);
    if (current) current.count++;
    else counts.set(nation.code, { nation, count: 1 });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.nation.code.localeCompare(b.nation.code))[0]?.nation || demoNations[0];
}
