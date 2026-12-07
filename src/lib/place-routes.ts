import { courses, findPlace, travelRoutes } from './data';
import { FEATURED_COURSES, type FeaturedCourse } from './featured-courses';
import { getMapNation, type MapNation } from './map-nations';
import { isFeaturedMapPlace, mapAttractions } from './map-places';
import type { Itinerary, Place } from './types';

/**
 * Round 11: recommended routes through a place, for the map's place card.
 * Curated courses and traveller routes come first; every place also gets one
 * "점 잇기" route to its nearest neighbours on the place web, so tapping any dot
 * shows a way to keep exploring. Each stop carries the nation holding it, so the
 * card can show how much land a route could win for your nation (demo).
 */
export type RouteStop = { placeId: string; name: string; x: number; y: number; nation: MapNation };
export type PlaceRoute = {
  id: string;
  title: string;
  meta: string;
  stops: RouteStop[];
  /** Where the route opens: a course or traveller page, or none for a generated link. */
  href?: string;
  /** The route as an itinerary, to start it from the map. */
  itinerary: Itinerary;
  kind: 'featured' | 'course' | 'travel' | 'link';
  /** Round 12: square thumbnail on the route card. */
  image: string;
  /** Featured courses: their map letter (A~E). */
  letter?: string;
  /** Round 13: featured courses draw in their own colour. */
  color?: string;
};

const byId = new Map(mapAttractions.map(place => [place.id, place]));
const located = (id: string) => byId.get(id) ?? findPlace(id);

const isPhoto = (src?: string): src is string => Boolean(src && !src.includes('/placeholders/'));
/** A real photo for the card: the route's own, else the first stop with a photo, else stop art. */
function thumbnail(stops: RouteStop[], own?: string) {
  if (isPhoto(own)) return own;
  const places = stops.map(stop => located(stop.placeId));
  return places.find(place => isPhoto(place?.photo))?.photo ?? places.find(place => isPhoto(place?.image))?.image ?? own ?? '/assets/placeholders/attraction.svg';
}

/** Round 13: a featured course as a route, for its course card and the place card. */
export function featuredRoute(course: FeaturedCourse): PlaceRoute | undefined {
  const itinerary: Itinerary = {
    id: course.id, title: course.title, subtitle: course.pitch, author: 'Buust', avatar: 'B', nation: '🌏',
    duration: `${course.days} · 약 ${course.hours}시간`, review: '', source: 'course', image: course.image, tags: ['대표 코스', course.title],
    stops: course.stops.flatMap((id, index) => { const stop = located(id); return stop ? [{ id: `${course.id}-${index + 1}`, placeId: stop.id, name: stop.name, minutes: Math.round(course.hours * 60 / course.stops.length), note: stop.description, productIds: [] }] : []; }),
  };
  const stops = stopsOf(itinerary);
  if (stops.length < 2) return undefined;
  return { id: course.id, title: course.title, meta: `${stops.length}곳 · ${course.days}(약 ${course.hours}시간) · ${course.area}`, stops, itinerary, kind: 'featured', image: course.image, letter: course.letter, color: course.color };
}

/** The featured course through this place, if any. */
function featured(place: Place): PlaceRoute[] {
  return FEATURED_COURSES.filter(course => course.stops.includes(place.id)).flatMap(course => featuredRoute(course) ?? []);
}

function stopsOf(route: Itinerary): RouteStop[] {
  return route.stops.flatMap(stop => {
    const place = located(stop.placeId);
    if (!place || !Number.isFinite(place.x) || !Number.isFinite(place.y)) return [];
    return [{ placeId: place.id, name: stop.name || place.name, x: place.x, y: place.y, nation: getMapNation(place) }];
  });
}

/** Stops another nation holds: land your nation could take on this route. */
export const routeGain = (route: PlaceRoute, mine: string) => route.stops.filter(stop => stop.nation.code !== mine).length;

function curated(place: Place): PlaceRoute[] {
  const seen = new Set<string>();
  const all: [Itinerary, 'course' | 'travel'][] = [...courses.map(route => [route, 'course'] as [Itinerary, 'course']), ...travelRoutes.map(route => [route, 'travel'] as [Itinerary, 'travel'])];
  return all.filter(([route]) => route.stops.some(stop => stop.placeId === place.id)).flatMap(([route, kind]) => {
    // Buust's guide courses reuse traveller routes: keep one of each stop list.
    const key = route.stops.map(stop => stop.placeId).join('>');
    if (seen.has(key)) return [];
    seen.add(key);
    const stops = stopsOf(route);
    if (stops.length < 2) return [];
    return [{ id: route.id, title: route.title, meta: [route.duration, kind === 'travel' ? `${route.author}의 여행` : route.tags[0]].filter(Boolean).join(' · '), stops, href: `/${kind === 'travel' ? 'travel' : 'courses'}/${route.id}`, itinerary: route, kind, image: thumbnail(stops, route.image) }];
  });
}

/** Map units (about 60 per km on the model) a generated step must cover at least. */
const MIN_STEP = 42;
/** The place and its nearest neighbours, walking outward one dot at a time. */
function linked(place: Place, mine: string): PlaceRoute {
  const start = { x: place.x, y: place.y };
  const picked: Place[] = [place];
  let at = start;
  for (let step = 0; step < 2; step++) {
    const next = mapAttractions
      // Each step reaches a different spot (not three shops on one beach)...
      .filter(other => picked.every(item => item.id !== other.id && Math.hypot(item.x - other.x, item.y - other.y) >= MIN_STEP))
      // ...nearby first, landmarks a little first, and a pull toward land your nation does not hold yet.
      .map(other => ({ other, cost: Math.hypot(other.x - at.x, other.y - at.y) * (getMapNation(other).code === mine ? 1.25 : 1) * (isFeaturedMapPlace(other) ? .75 : 1) }))
      .sort((a, b) => a.cost - b.cost)[0]?.other;
    if (!next) break;
    picked.push(next);
    at = { x: next.x, y: next.y };
  }
  const last = picked[picked.length - 1];
  const itinerary: Itinerary = {
    id: `link-${place.id}`, title: `${place.name}에서 ${last.name}까지`, subtitle: '가까운 명소를 이어 걷는 추천 동선', author: 'Buust', avatar: 'B', nation: '🌏',
    duration: `${picked.length * 45}분`, review: '', source: 'saved', image: place.photo, tags: ['점 잇기', '구석구석'],
    stops: picked.map((item, index) => ({ id: `link-${place.id}-${index + 1}`, placeId: item.id, name: item.name, minutes: 45, note: item.description, productIds: [] })),
  };
  const stops = stopsOf(itinerary);
  return { id: itinerary.id, title: itinerary.title, meta: `가까운 ${picked.length}곳 잇기 · 약 ${Math.round(picked.length * 45 / 60)}시간`, stops, itinerary, kind: 'link', image: thumbnail(stops) };
}

const cache = new Map<string, PlaceRoute[]>();
/** Routes through a place: its featured course (A~D) first, then curated ones, then one nearby link. */
export function routesThrough(place: Place, mine: string, limit = 4): PlaceRoute[] {
  const key = `${place.id}:${mine}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const list = [...featured(place), ...curated(place)].slice(0, limit - 1);
  list.push(linked(place, mine));
  cache.set(key, list);
  return list;
}
