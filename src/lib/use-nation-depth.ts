'use client';

import { useMemo } from 'react';
import { findPlace } from './data';
import { nationForProfile } from './map-nations';
import { nationDepth, nationDepthRanking, personalDepth } from './nation-depth';
import { useBuust } from './store';

/**
 * Round 16: your nation (from the profile, or ?nation=) in the depth ranking,
 * with your own check-ins counted for it, and your personal depth score.
 */
export function useNationDepth() {
  const { profile, checkins } = useBuust();
  const mine = nationForProfile(profile.nation);
  // Newest first, as the store keeps them.
  const places = useMemo(() => checkins.flatMap(id => findPlace(id) ?? []), [checkins]);
  return useMemo(() => {
    const visits = { code: mine.code, places };
    return { mine, places, ranking: nationDepthRanking(visits), standing: nationDepth(mine.code, visits), personal: personalDepth(places) };
  }, [mine, places]);
}
