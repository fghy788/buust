'use client';

import { useSyncExternalStore } from 'react';
import { findPlace } from './data';
import { featuredCourse } from './featured-courses';

/**
 * Round 16: links into the map home. `/?course=featured-a` … `featured-e` opens
 * that course card, `/?place=<placeId>` opens that landmark card. The course tab
 * and My 「내 부산 정복」 link here.
 */
export const mapCourseHref = (courseId: string) => `/?course=${encodeURIComponent(courseId)}`;
export const mapPlaceHref = (placeId: string) => `/?place=${encodeURIComponent(placeId)}`;

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}

/**
 * The deep link in the current address. Empty on the server and during
 * hydration (no mismatch), then the real query on the client.
 */
export function useMapDeepLink() {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => '');
  const params = new URLSearchParams(search);
  const courseId = params.get('course');
  const placeId = params.get('place');
  const course = courseId ? featuredCourse(courseId) : undefined;
  const place = placeId ? findPlace(placeId) : undefined;
  return { key: course || place ? search : '', course, place };
}
