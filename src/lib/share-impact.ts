/**
 * How far Buust routes spread on social media. Demo figures: each route's
 * shares and followers come from a hash of its id, so they stay the same on
 * every visit.
 */

const hash = (text: string) => [...text].reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 7);

/** The last seven days across Buust. */
export const shareImpact = {
  weekShares: 3420,
  followers: 812,
  topNation: 'JP',
};

/** How often one traveller's route was shared, and how many people then walked it. */
export function routeShareStats(routeId: string) {
  const value = hash(routeId);
  return { shares: 140 + value % 820, followers: 24 + (value >>> 8) % 150 };
}
