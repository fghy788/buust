import { products } from './data';
import { FEATURED_COURSES, type FeaturedCourse } from './featured-courses';
import type { MapNation } from './map-nations';
import { mapAttractions } from './map-places';
import { getOccupation, sharePercent } from './occupation';
import type { Place, Product } from './types';

/**
 * Round 13: who is taking a featured course, summed over its stops (demo).
 * Courses are for travellers from abroad, so Korean (local) visits are left
 * out: the course card shows which foreign nations walk it most and the
 * discount each one has won at the stops it holds. Presentation fixtures only.
 */
const LOCAL = 'KR';

export type CourseNation = {
  nation: MapNation;
  visitors: number;
  /** Share of the course's foreign visitors, in whole percent. */
  share: number;
  /** Stops this nation holds. */
  held: number;
  /** Best discount it has won on the course (0 when it holds no stop). */
  discount: number;
};
export type CourseDeal = { kind: '숙소' | '식사'; name: string; detail: string; off: number; image: string; productId?: string };
export type CourseStanding = { course: FeaturedCourse; places: Place[]; nations: CourseNation[]; total: number; leader: CourseNation; deals: CourseDeal[] };

const byId = new Map(mapAttractions.map(place => [place.id, place]));
const off = (product: Product) => Math.round((1 - product.price / product.originalPrice) * 100);
const isPhoto = (src: string) => src.startsWith('/assets/photos/');

/** Partner offers in the districts the course runs through, the busiest district first. */
function deals(course: FeaturedCourse, places: Place[]): CourseDeal[] {
  const weight = new Map<string, number>();
  for (const place of places) weight.set(place.district, (weight.get(place.district) ?? 0) + 1);
  const pick = (kind: Product['kind']) => products
    .filter(product => product.kind === kind && weight.has(product.district) && isPhoto(product.image))
    .sort((a, b) => weight.get(b.district)! - weight.get(a.district)! || b.rating - a.rating || a.id.localeCompare(b.id))[0];
  const list: CourseDeal[] = [];
  const hotel = pick('숙박권');
  if (hotel) list.push({ kind: '숙소', name: hotel.merchant, detail: hotel.title, off: off(hotel), image: hotel.image, productId: hotel.id });
  else if (course.stay) list.push({ kind: '숙소', ...course.stay });
  const meal = pick('식사권');
  if (meal) list.push({ kind: '식사', name: meal.merchant, detail: meal.title.replace(/ 식사권$/, ''), off: off(meal), image: meal.image, productId: meal.id });
  return list;
}

const cache = new Map<string, CourseStanding>();
export function courseStanding(course: FeaturedCourse): CourseStanding {
  const cached = cache.get(course.id);
  if (cached) return cached;
  const places = course.stops.flatMap(id => byId.get(id) ?? []);
  const totals = new Map<string, CourseNation>();
  for (const place of places) {
    const occupation = getOccupation(place);
    for (const item of occupation.visitors) {
      if (item.nation.code === LOCAL) continue;
      const row = totals.get(item.nation.code) ?? { nation: item.nation, visitors: 0, share: 0, held: 0, discount: 0 };
      row.visitors += item.visitors;
      if (occupation.nation.code === item.nation.code) { row.held++; row.discount = Math.max(row.discount, occupation.discount); }
      totals.set(item.nation.code, row);
    }
  }
  const nations = [...totals.values()].sort((a, b) => b.visitors - a.visitors || a.nation.code.localeCompare(b.nation.code));
  const total = nations.reduce((sum, item) => sum + item.visitors, 0);
  nations.forEach(item => { item.share = sharePercent(item.visitors, total); });
  const standing = { course, places, nations, total, leader: nations[0], deals: deals(course, places) };
  cache.set(course.id, standing);
  return standing;
}

export const courseById = (id: string) => FEATURED_COURSES.find(course => course.id === id);
