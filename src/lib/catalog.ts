import restaurantSnapshot from '../../data/catalog/restaurants.json';
import attractionSnapshot from '../../data/catalog/attractions.json';
import themeSnapshot from '../../data/catalog/themes.json';
import metadataSnapshot from '../../data/catalog/metadata.json';
import type { Itinerary, Place } from './types';
import { geoToMap } from './busan-geo';
import { catalogLandmarkArt } from './landmark-art';

export type SourceReference = { name: string; url: string; type?: string; claim?: string; publishedAt?: string; accessStatus?: string };
export type CatalogRecord = {
  id: string; name: string; district: string; category: string; address: string;
  latitude: number | null; longitude: number | null; description: string;
  sourceUrl: string; sourceName: string; sourceRecordId: string; checkedAt: string;
  sourceUpdatedAt?: string; tags: string[]; photo: string; photoCredit?: string;
  listingKind?: string; aliases?: string[];
};
export type Restaurant = CatalogRecord & {
  category: 'restaurant' | 'cafe'; menu: string; rank?: number; rankingScore: number;
  rankingReason: string; editorialSources: SourceReference[]; awards: string[];
  demoProductIds: string[];
};
export type FoodTheme = {
  id: string; title: string; subtitle: string; theme: string; description: string;
  estimatedDuration: string; stops: { name: string; note: string; minutes: number; optional?: boolean; choiceGroup?: string; foodRole?: string }[];
  sourceUrls: string[];
};
export const restaurants = restaurantSnapshot as Restaurant[];
export const attractions = attractionSnapshot as CatalogRecord[];
export const foodThemes = themeSnapshot as FoodTheme[];
export const catalogMetadata = metadataSnapshot;
export const topRestaurants = restaurants.filter(item => item.rank && item.rank <= 100).sort((a, b) => a.rank! - b.rank!);
export const findRestaurant = (id: string) => restaurants.find(item => item.id === id);
export const findAttraction = (id: string) => attractions.find(item => item.id === id);
export const normalizeName = (name: string) => name.toLowerCase().replace(/[\s·ㆍ()（）\[\]「」〈〉-]/g, '');

export function matchesQuery(record: CatalogRecord, query: string) {
  const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const haystack = `${record.name} ${(record.aliases || []).join(' ')} ${record.district} ${record.address} ${record.description} ${record.tags.join(' ')} ${'menu' in record ? record.menu : ''}`.toLocaleLowerCase();
  return terms.every(term => haystack.includes(term));
}

function schematicPosition(record: CatalogRecord) {
  // Same warp as the district borders, so pins sit in the right district.
  if (record.latitude != null && record.longitude != null) return geoToMap(record.latitude, record.longitude);
  return { x: 270, y: 330 };
}
export const catalogPlaces: Place[] = attractions.filter(record => record.listingKind !== 'article').map(record => ({
  id: record.id, name: record.name, district: record.district, category: record.category,
  description: record.description, image: catalogLandmarkArt(record.id) || record.photo || '/assets/placeholders/attraction.svg',
  photo: record.photo || '/assets/placeholders/attraction.svg', ...schematicPosition(record),
  nation: '', tags: record.tags, address: record.address, latitude: record.latitude,
  longitude: record.longitude, catalogId: record.id, dataKind: 'public',
}));
export const restaurantPlaces: Place[] = restaurants.map(record => ({
  id: `food-place-${record.id}`, name: record.name, district: record.district,
  category: record.category === 'cafe' ? '카페' : '맛집', description: record.description,
  image: record.photo || '/assets/placeholders/food.svg', photo: record.photo || '/assets/placeholders/food.svg',
  ...schematicPosition(record), nation: '', tags: record.tags, address: record.address,
  latitude: record.latitude, longitude: record.longitude, catalogId: record.id, dataKind: 'restaurant',
}));

export function findPlaceByName(places: Place[], name: string) {
  const key = normalizeName(name);
  const aliases: Record<string, string[]> = {
    '광안리해수욕장': ['광안대교'], '해운대해수욕장': ['해운대'], '용두산공원': ['부산타워'],
    '기장시장': ['기장시장'], 'BIFF광장': ['BIFF 광장'], '송정해수욕장': ['송정해수욕장'],
  };
  const exact = places.find(place => normalizeName(place.name) === key);
  if (exact) return exact;
  const alias = (aliases[name] || []).map(alias => places.find(place => normalizeName(place.name) === normalizeName(alias))).find(Boolean);
  if (alias) return alias;
  return places.find(place => normalizeName(place.name.replace(/\s*(본점|해운대본점)$/, '')) === key);
}

export function makeFoodCourses(places: Place[]): Itinerary[] {
  return foodThemes.flatMap(theme => {
    const resolved = theme.stops.map(stop => ({ ...stop, place: findPlaceByName(places, stop.name) }));
    if (resolved.some(stop => !stop.place) || resolved.length < 2) return [];
    const first = resolved[0].place!;
    return [{
      id: theme.id, title: theme.title, subtitle: theme.subtitle, author: 'Buust', avatar: 'B', nation: '🇰🇷',
      duration: theme.estimatedDuration, review: theme.description, source: 'course' as const,
      image: first.photo, tags: [theme.theme, '미식 투어', '추천 동선'],
      stops: resolved.map((stop, index) => ({ id: `${theme.id}-${index + 1}`, placeId: stop.place!.id,
        name: stop.name, minutes: stop.minutes, note: stop.note, productIds: [] })),
    }];
  });
}

export function distanceFrom(latitude: number, longitude: number, other: { latitude: number | null; longitude: number | null }) {
  if (other.latitude == null || other.longitude == null) return Number.POSITIVE_INFINITY;
  const rad = Math.PI / 180, lat = (other.latitude - latitude) * rad, lon = (other.longitude - longitude) * rad;
  const h = Math.sin(lat / 2) ** 2 + Math.cos(latitude * rad) * Math.cos(other.latitude * rad) * Math.sin(lon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

export function restaurantsNear(latitude: number, longitude: number, limit = 12) {
  const ranked = restaurants.map(restaurant => ({ ...restaurant, distance: distanceFrom(latitude, longitude, restaurant) }))
    .filter(item => Number.isFinite(item.distance)).sort((a, b) => a.distance - b.distance);
  const close = ranked.filter(item => item.distance <= 3);
  return (close.length ? close : ranked.filter(item => item.distance <= 12)).slice(0, limit);
}
