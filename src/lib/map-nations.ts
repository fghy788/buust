import type { Place } from './types';

/** color: flag colour; accent: second flag colour (split fill); soft: the
 * pastel tint of the older map floors; team: the one saturated colour a nation
 * paints its territory with on the KYRO-style map (round 5); pastel: the
 * territory colour of the default map, in the app's lavender-pink tone (round 6). */
export type MapNation = { code: string; flag: string; label: string; demo: true; color: string; accent?: string; soft: string; softAccent?: string; team: string; pastel: string };
type NationPlace = Pick<Place, 'id' | 'nation' | 'x' | 'y'>;

// Presentation fixtures only: these are not nationality or visitor statistics.
// Team colours are one distinct hue per nation, like KYRO's crew colours, so
// two red flags (JP, KR) never look alike on the map. Pastels keep those six
// hues apart but at the app's softness: rose, periwinkle, lilac, mint, sage, peach.
const demoNations: MapNation[] = [
  { code: 'JP', flag: '🇯🇵', label: '일본', demo: true, color: '#e0444f', soft: '#f6a9b6', team: '#ef4b63', pastel: '#f4a2bb' },
  { code: 'US', flag: '🇺🇸', label: '미국', demo: true, color: '#2f4fb5', soft: '#9fb3f2', team: '#3d6cf0', pastel: '#9db2f5' },
  { code: 'TW', flag: '🇹🇼', label: '대만', demo: true, color: '#b23a8e', soft: '#e3a6d6', team: '#9a4fe0', pastel: '#c9a4ef' },
  // 태극: red and blue halves.
  { code: 'KR', flag: '🇰🇷', label: '대한민국', demo: true, color: '#cd2e3a', accent: '#0047a0', soft: '#f3b1bd', softAccent: '#a5bdf0', team: '#12aaa0', pastel: '#95dcd2' },
  { code: 'AU', flag: '🇦🇺', label: '호주', demo: true, color: '#0f8a55', accent: '#f2bf2a', soft: '#9fe0c2', softAccent: '#f6dc8f', team: '#25a855', pastel: '#b2dc9f' },
  { code: 'SG', flag: '🇸🇬', label: '싱가포르', demo: true, color: '#e8742c', soft: '#f7c39d', team: '#f28a2e', pastel: '#f7c197' },
  // Round 13: Portugal (the 생태공원 course), in a butter yellow no other nation uses.
  { code: 'PT', flag: '🇵🇹', label: '포르투갈', demo: true, color: '#046a38', accent: '#da291c', soft: '#a6dcbc', softAccent: '#f3aaa3', team: '#e0b11b', pastel: '#f1d98a' },
];
const fallbackColors = { color: '#8c7aa8', soft: '#d8cdea', team: '#8c7aa8', pastel: '#d4c8ea' };
/** KYRO paints the runner's own territory bright yellow; here, your nation's. */
export const MINE_COLOR = '#ffd60a';
/** Territory colour: yellow for your own nation, the team colour otherwise. */
export const teamColor = (nation: Pick<MapNation, 'code' | 'team'>, mine?: string) => nation.code === mine ? MINE_COLOR : nation.team;
export const mapDemoNations: readonly MapNation[] = demoNations;
const byCode = new Map(demoNations.map(nation => [nation.code, nation]));
export const nationByCode = (code: string): MapNation | undefined => byCode.get(code);
const aliases: Record<string, string> = { 한국: 'KR', 남한: 'KR', korea: 'KR', 'south korea': 'KR', japan: 'JP', 'united states': 'US', usa: 'US', taiwan: 'TW', australia: 'AU', singapore: 'SG', portugal: 'PT' };
/** The traveller's own team on the map, from the profile's nation text
 * ("대한민국", "KR", "🇰🇷", "Japan"). Unknown values fall back to Korea. */
export function nationForProfile(value: string): MapNation {
  const text = value.trim(), lower = text.toLowerCase();
  return demoNations.find(nation => nation.label === text || nation.code === text.toUpperCase() || nation.flag === text)
    ?? byCode.get(aliases[lower] ?? aliases[text] ?? '') ?? byCode.get('KR')!;
}
/** Flag artwork (SVG, flag-icons MIT) for the demo nations. Emoji flags do not
 * render on Windows, so the map floor and new panels use these images. */
export const flagImage = (nation: Pick<MapNation, 'code'>): string | undefined =>
  byCode.has(nation.code) ? `/assets/flags/${nation.code.toLowerCase()}.svg` : undefined;
/** Bar and legend colour, the same as the nation's territory on the default
 * map. Your own nation keeps its colour; the map and panels mark it with a
 * glowing white rim and a pink highlight instead of a different colour. */
export const nationFill = (nation: MapNation) => nation.pastel;
// Round 11: each nation's travellers gather around a home ground (map x/y), so
// the place web reads as territories that meet, and fight, at their borders.
// Presentation fixtures only: not real visitor statistics.
const homeGrounds: { code: string; x: number; y: number; reach: number }[] = [
  { code: 'JP', x: 205, y: 390, reach: 1.05 }, // 남포·중구·부산역
  { code: 'TW', x: 105, y: 470, reach: 1 }, // 감천·다대포·송도
  { code: 'US', x: 450, y: 262, reach: 1.1 }, // 해운대·센텀
  { code: 'SG', x: 500, y: 130, reach: 1 }, // 기장·송정
  { code: 'AU', x: 330, y: 478, reach: .95 }, // 영도·태종대
  { code: 'PT', x: 95, y: 215, reach: 1.05 }, // 강서·사상 생태공원 (round 13)
  { code: 'KR', x: 305, y: 210, reach: .8 }, // 동래·연제·금정
  { code: 'KR', x: 372, y: 340, reach: .7 }, // 광안리·남구 바닷가
];
export type Territory = { owner: MapNation; rival: MapNation; /** 0 on the border, 1 deep inside. */ hold: number };
const territories = new Map<string, Territory>();
const placeHash = (id: string, salt: string) => {
  let hash = 2166136261;
  for (const character of `${salt}:${id}`) hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619);
  return hash >>> 0;
};
/** Which nation holds a place and who is pushing at its border (demo). */
export function territoryOf(place: Pick<Place, 'id' | 'x' | 'y'>): Territory | undefined {
  if (!Number.isFinite(place.x) || !Number.isFinite(place.y)) return undefined;
  const cached = territories.get(place.id);
  if (cached) return cached;
  // A little noise per place lets the borders interleave instead of running straight.
  const noise = (placeHash(place.id, 'border') % 41) - 20;
  const best = new Map<string, number>();
  for (const ground of homeGrounds) {
    const distance = Math.hypot(place.x - ground.x, place.y - ground.y) / ground.reach + (ground.code === 'KR' ? noise * .6 : noise * (ground.code.charCodeAt(0) % 2 ? .5 : -.5));
    best.set(ground.code, Math.min(best.get(ground.code) ?? Infinity, distance));
  }
  const [first, second] = [...best].sort((a, b) => a[1] - b[1]);
  const territory = { owner: byCode.get(first[0])!, rival: byCode.get(second[0])!, hold: Math.min(1, Math.max(0, (second[1] - first[1]) / 70)) };
  territories.set(place.id, territory);
  return territory;
}
const known = new Map(demoNations.map(nation => [nation.flag, nation]));
const countryNames = new Intl.DisplayNames(['ko'], { type: 'region' });

export function getMapNation(place: NationPlace): MapNation {
  const occupier = territoryOf(place)?.owner;
  if (occupier) return occupier;
  const flag = place.nation.trim();
  const existing = known.get(flag);
  if (existing) return existing;
  if (/^[\u{1F1E6}-\u{1F1FF}]{2}$/u.test(flag)) {
    const code = [...flag].map(character => String.fromCharCode(character.codePointAt(0)! - 0x1f1a5)).join('');
    return { code, flag, label: countryNames.of(code) || code, demo: true, ...fallbackColors };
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
