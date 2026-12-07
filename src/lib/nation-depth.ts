import { mapDemoNations, type MapNation } from './map-nations';
import { mapAttractions } from './map-places';
import { getOccupation, josa, occupationStandings, territoryFeed, type TerritoryEvent } from './occupation';
import type { Place } from './types';

/**
 * Round 16: 나라 순위 is depth, not crowd. "많이 온 나라가 아니라, 부산을 깊이
 * 다닌 나라가 이긴다." A nation's depth is the places its travellers visited,
 * per traveller: Σ visits (a hidden spot counts 1.5) ÷ travellers.
 *
 * The land stays as it was: a district, a landmark and a course belong to the
 * nation with the most visits there (occupation.ts, course-standing.ts). Only
 * the nation-against-nation ranking (standings panel, my-nation chip, podium,
 * the 마이 tab) uses depth.
 *
 * Presentation fixtures: traveller counts are demo values, set so the story
 * reads (Japan brings the most visits but ranks second; Taiwan, with fewer
 * visits, walks deeper and leads by a little). Not real statistics.
 */

/** Visits outside the four crowded tourist hubs count this much more. */
export const HIDDEN_WEIGHT = 1.5;
/** 해운대·광안리(수영구)·남포(중구)·서면(부산진구): where most trips stop. */
const HUB_DISTRICTS = new Set(['해운대구', '수영구', '중구', '부산진구']);
export const HUB_LABEL = '해운대·광안리·남포·서면';
/** A 숨은 명소: any place outside the crowded hubs. */
export const isHiddenPlace = (place: Pick<Place, 'district'>) => !HUB_DISTRICTS.has(place.district);
/** One visit's weight in the depth score. */
export const visitWeight = (place: Pick<Place, 'district'>) => isHiddenPlace(place) ? HIDDEN_WEIGHT : 1;

/** Demo travellers per nation (people who came to Busan and use the app). */
const TRAVELLERS: Record<string, number> = {
  JP: 15400, US: 14800, KR: 14600, TW: 10800, SG: 11800, CN: 11800, AU: 11100,
  KZ: 3400, VN: 2500, PT: 2100, TH: 2700, FR: 2350,
};

export type NationDepth = {
  nation: MapNation;
  /** 1 = deepest. */
  rank: number;
  /** Rank by raw visits (the old crowd ranking), kept as a side number. */
  visitorRank: number;
  /** Cumulative visits across Busan (raw count). */
  visits: number;
  /** Of those, visits to hidden spots. */
  hiddenVisits: number;
  /** Σ visits with hidden spots weighted 1.5. */
  weighted: number;
  travellers: number;
  /** weighted ÷ travellers, unrounded. */
  depth: number;
  /** depth to one decimal, as shown ("4.1"). */
  label: string;
};

type Totals = { visits: number; hidden: number };
const base: Map<string, Totals> = (() => {
  const totals = new Map<string, Totals>();
  for (const place of mapAttractions) {
    const hidden = isHiddenPlace(place);
    for (const item of getOccupation(place).visitors) {
      const row = totals.get(item.nation.code) ?? { visits: 0, hidden: 0 };
      row.visits += item.visitors;
      if (hidden) row.hidden += item.visitors;
      totals.set(item.nation.code, row);
    }
  }
  return totals;
})();
const visitorOrder = occupationStandings.map(item => item.nation.code);
export const depthLabel = (depth: number) => (Math.round(depth * 10) / 10).toFixed(1);

/** The traveller's own check-ins, added to their nation (demo). */
export type MyVisits = { code: string; places: Pick<Place, 'district'>[] };

/**
 * Every demo nation ranked by depth, deepest first. Pass your own check-ins to
 * count them for your nation (you are one of its demo travellers).
 */
export function nationDepthRanking(mine?: MyVisits): NationDepth[] {
  const rows = mapDemoNations.map(nation => {
    const totals = base.get(nation.code) ?? { visits: 0, hidden: 0 };
    const extra = mine?.code === nation.code ? mine.places : [];
    const visits = totals.visits + extra.length;
    const hiddenVisits = totals.hidden + extra.filter(isHiddenPlace).length;
    const weighted = visits - hiddenVisits + hiddenVisits * HIDDEN_WEIGHT;
    const travellers = TRAVELLERS[nation.code] ?? Math.max(1, Math.round(visits / 3));
    const depth = weighted / travellers;
    const visitorRank = visitorOrder.indexOf(nation.code) + 1 || visitorOrder.length + 1;
    return { nation, rank: 0, visitorRank, visits, hiddenVisits, weighted, travellers, depth, label: depthLabel(depth) };
  });
  rows.sort((a, b) => b.depth - a.depth || a.nation.code.localeCompare(b.nation.code));
  rows.forEach((row, index) => { row.rank = index + 1; });
  return rows;
}

export type NationDepthStanding = NationDepth & {
  /** The nation one place above (undefined for first place). */
  ahead?: NationDepth;
  /** Shown gap to the nation ahead, per traveller ("0.2"); "" when first. */
  gapLabel: string;
  /** Hidden-spot visits your nation still needs to pass the nation ahead (0 when first). */
  hiddenToPass: number;
  /** Lead over the nation behind, per traveller, when first. */
  leadLabel: string;
};

/** Where one nation stands in the depth ranking, and what it takes to climb. */
export function nationDepth(code: string, mine?: MyVisits): NationDepthStanding {
  const ranking = nationDepthRanking(mine);
  const index = Math.max(0, ranking.findIndex(row => row.nation.code === code));
  const row = ranking[index] ?? ranking[0];
  const ahead = index > 0 ? ranking[index - 1] : undefined;
  const behind = ranking[index + 1];
  const gap = ahead ? Number(ahead.label) - Number(row.label) : 0;
  const needed = ahead ? ahead.depth * row.travellers - row.weighted : 0;
  return {
    ...row, ahead,
    gapLabel: ahead ? Math.max(.1, gap).toFixed(1) : '',
    hiddenToPass: ahead ? Math.floor(needed / HIDDEN_WEIGHT) + 1 : 0,
    leadLabel: !ahead && behind ? Math.max(.1, Number(row.label) - Number(behind.label)).toFixed(1) : '',
  };
}

/** Your own depth: the places you checked in at, hidden spots counting 1.5. */
export function personalDepth(places: Pick<Place, 'district'>[]) {
  const hidden = places.filter(isHiddenPlace).length;
  return { places: places.length, hidden, score: places.length - hidden + hidden * HIDDEN_WEIGHT };
}

/** "+0.4", "-1.1", "±0" for your score against your nation's average. */
export function signedPlaces(value: number) {
  const rounded = Math.round(value * 10) / 10;
  return rounded > 0 ? `+${rounded.toFixed(1)}` : rounded < 0 ? `−${Math.abs(rounded).toFixed(1)}` : '±0';
}

/**
 * Live ticker: the land news (occupation.ts) with depth races mixed in, a depth
 * story first. Demo narration of the fixture data.
 */
export const liveFeed: TerritoryEvent[] = (() => {
  const ranking = nationDepthRanking();
  const [first, second] = ranking;
  const depthEvents: Omit<TerritoryEvent, 'when'>[] = [];
  if (first && second) depthEvents.push({
    id: 'depth-race', nation: second.nation, kind: 'chase',
    text: `${josa(second.nation.label, '이', '가')} 깊이 1위 ${josa(first.nation.label, '을', '를')} 1인당 ${depthLabel(Number(first.label) - Number(second.label))}곳 차로 추격 중`,
  });
  // The nation that climbs the most from the crowd ranking to the depth ranking.
  const climber = [...ranking].filter(row => row.rank < row.visitorRank && !row.nation.minor)
    .sort((a, b) => (b.visitorRank - b.rank) - (a.visitorRank - a.rank))[0];
  if (climber) depthEvents.push({
    id: 'depth-climb', nation: climber.nation, kind: 'hold',
    text: `방문자 ${climber.visitorRank}위 ${josa(climber.nation.label, '이', '가')} 숨은 명소를 다니며 깊이 ${climber.rank}위 · 1인당 ${climber.label}곳`,
  });
  // The crowd leader that slips: many visits, few places each.
  const slipper = ranking.filter(row => row.rank > row.visitorRank && row.nation.code !== 'KR')
    .sort((a, b) => (b.rank - b.visitorRank) - (a.rank - a.visitorRank))[0];
  if (slipper) depthEvents.push({
    id: 'depth-slip', nation: slipper.nation, kind: 'chase',
    text: `방문자 ${slipper.visitorRank}위 ${josa(slipper.nation.label, '은', '는')} 깊이 ${slipper.rank}위 · 붐비는 해변에 머물러요`,
  });
  // Depth news at 1st, 4th and 7th, the land news around it.
  const events: Omit<TerritoryEvent, 'when'>[] = territoryFeed.map(({ id, nation, kind, text }) => ({ id, nation, kind, text }));
  depthEvents.forEach((event, index) => events.splice(index * 3, 0, event));
  const when = ['방금', '1분 전', '4분 전', '6분 전', '9분 전', '11분 전', '15분 전', '18분 전', '25분 전', '32분 전', '41분 전'];
  return events.map((event, index) => ({ ...event, when: when[index] ?? `${index * 5}분 전` }));
})();
