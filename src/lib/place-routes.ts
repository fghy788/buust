import { courses, findPlace, travelRoutes } from './data';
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
  kind: 'course' | 'travel' | 'link';
};

const byId = new Map(mapAttractions.map(place => [place.id, place]));
const located = (id: string) => byId.get(id) ?? findPlace(id);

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
    return [{ id: route.id, title: route.title, meta: [route.duration, kind === 'travel' ? `${route.author}의 여행` : route.tags[0]].filter(Boolean).join(' · '), stops, href: `/${kind === 'travel' ? 'travel' : 'courses'}/${route.id}`, itinerary: route, kind }];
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
  return { id: itinerary.id, title: itinerary.title, meta: `가까운 ${picked.length}곳 잇기 · 약 ${Math.round(picked.length * 45 / 60)}시간`, stops: stopsOf(itinerary), itinerary, kind: 'link' };
}

const cache = new Map<string, PlaceRoute[]>();
/** Routes through a place: curated ones first, then one nearby link. */
export function routesThrough(place: Place, mine: string, limit = 4): PlaceRoute[] {
  const key = `${place.id}:${mine}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const list = curated(place).slice(0, limit - 1);
  list.push(linked(place, mine));
  cache.set(key, list);
  return list;
}
