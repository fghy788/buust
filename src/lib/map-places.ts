import { places } from './data';
import { attractions, normalizeName, type CatalogRecord } from './catalog';
import type { Place } from './types';

// A read-only view of the existing catalogue. Keep this helper downstream of
// data.ts: neither data.ts nor catalog.ts should import it.
type MapRecord = CatalogRecord & { curatedId?: string; mapEligible?: boolean };
const records = new Map(attractions.map(record => [record.id, record as MapRecord]));
const primaryLandmarks = ['gwangalli', 'yongdusan', 'gamcheon', 'haeundae', 'gijang'];
const foodCategories = new Set([
  'restaurant', 'cafe', '식당', '음식점', '맛집', '카페', '커피숍',
  '레스토랑', '베이커리', '브런치', '식음료', '음식', '음료', '술집', '주점',
]);
// Both are filed under culture by VisitBusan, but their source tags explicitly
// identify a wine bar / LP cafe. They remain available in explicit searches.
const foodVenueIds = new Set(['vb-place-2166', 'vb-place-2119']);
const nameAliases: Record<string, string> = { '해운대': '해운대해수욕장' };

function sourceRecord(place: Place) {
  return records.get(place.catalogId || place.id);
}

function isFoodVenue(place: Place) {
  return place.dataKind === 'restaurant'
    || foodCategories.has(normalizeName(place.category))
    || foodVenueIds.has(place.id)
    || foodVenueIds.has(place.catalogId || '');
}

function hasMapPosition(place: Place) {
  if (!Number.isFinite(place.x) || !Number.isFinite(place.y)) return false;
  const record = sourceRecord(place);
  if (record?.listingKind === 'article' || record?.mapEligible === false) return false;
  // Curated places deliberately use the original illustration coordinates.
  // Public records without coordinates must not inherit the catalogue's
  // fallback point, which would stack unrelated articles in one location.
  if (!place.dataKind) return true;
  return typeof place.latitude === 'number' && Number.isFinite(place.latitude)
    && Math.abs(place.latitude) <= 90
    && typeof place.longitude === 'number' && Number.isFinite(place.longitude)
    && Math.abs(place.longitude) <= 180;
}

/** True for a tourism landmark with an existing illustrated 3D asset. */
export function isFeaturedMapPlace(place: Place): boolean {
  return !isFoodVenue(place) && place.image.startsWith('/assets/landmarks/');
}

function priority(place: Place) {
  const primary = primaryLandmarks.indexOf(place.id);
  if (primary !== -1) return primary;
  if (isFeaturedMapPlace(place)) return 10;
  return !place.dataKind ? 20 : 30;
}

function canonicalName(name: string) {
  const normalized = normalizeName(name);
  return nameAliases[normalized] || normalized;
}

function uniquePlaces(candidates: Place[]) {
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  // Stable sorting chooses the curated landmark, keeping its ID and original
  // x/y, before any public record of that same attraction.
  return [...candidates].sort((a, b) => priority(a) - priority(b)).filter(place => {
    const record = sourceRecord(place);
    const ids = [place.id, place.catalogId, record?.curatedId].filter((id): id is string => Boolean(id));
    const names = [place.name, record?.name, ...(record?.aliases || [])]
      .filter((name): name is string => Boolean(name)).map(canonicalName);
    if (ids.some(id => seenIds.has(id)) || names.some(name => seenNames.has(name))) return false;
    ids.forEach(id => seenIds.add(id));
    names.forEach(name => seenNames.add(name));
    return true;
  });
}

const searchablePlaces = uniquePlaces(places.filter(hasMapPosition));

/** Expanded default tourism pool; the two existing hotel landmarks stay. */
export const mapAttractions: Place[] = searchablePlaces.filter(place => !isFoodVenue(place));

function queryMatches(place: Place, terms: string[]) {
  const record = sourceRecord(place);
  const tourism = isFoodVenue(place) ? '' : '관광지 명소';
  const text = normalizeName([
    place.name, place.district, place.category, ...place.tags,
    record?.name || '', ...(record?.aliases || []), tourism,
  ].join(' '));
  return terms.every(term => text.includes(term));
}

/** Queries retain restaurant/cafe search; the unfiltered map stays tourism-first.
 * No result cap or coordinate offsets: the viewer handles zoom and collisions.
 */
export function selectMapPlaces(query = '', filter = '추천'): Place[] {
  const terms = query.trim().split(/\s+/).map(normalizeName).filter(Boolean);
  if (terms.length) {
    const exact = canonicalName(query.trim());
    return searchablePlaces.filter(place => queryMatches(place, terms)).sort((a, b) =>
      Number(canonicalName(b.name) === exact) - Number(canonicalName(a.name) === exact));
  }
  const normalizedFilter = normalizeName(filter);
  if (!normalizedFilter || ['추천', '전체', '관광지'].includes(normalizedFilter)) return [...mapAttractions];
  const source = foodCategories.has(normalizedFilter) ? searchablePlaces : mapAttractions;
  const category = normalizedFilter === 'restaurant' || normalizedFilter === '식당' ? '맛집'
    : normalizedFilter === 'cafe' ? '카페' : filter;
  return source.filter(place => place.category === category || place.tags.includes(category));
}
