import { findAttraction, restaurants, restaurantsNear, type Restaurant } from './catalog';
import { isFeaturedMapPlace, mapAttractions } from './map-places';
import { landmarkHotelIds, shopLandmarks as legacyLandmarks, type ShopLandmark } from './shop-catalog';

// Keep this module downstream of data.ts / map-places.ts. shop-catalog.ts is
// imported by data.ts, so the expanded UI catalogue must not be added there.
export type ShopAttraction = Omit<ShopLandmark, 'latitude' | 'longitude'> & {
  latitude: number | null;
  longitude: number | null;
  district: string;
  category: string;
  image: string;
  tags: string[];
  illustrated: boolean;
};
export type ShopRestaurant = Restaurant & { distance: number | null };

export const shopLandmarks: ShopAttraction[] = mapAttractions.map(place => {
  const existing = legacyLandmarks.find(item => item.placeId === place.id);
  const record = place.catalogId ? findAttraction(place.catalogId) : undefined;
  return {
    id: existing?.id || place.id,
    placeId: place.id,
    name: existing?.name || place.name,
    description: existing?.description || place.description,
    area: existing?.area || `${place.district} · ${place.category}`,
    latitude: existing?.latitude ?? place.latitude ?? null,
    longitude: existing?.longitude ?? place.longitude ?? null,
    district: place.district,
    category: place.category,
    image: place.image,
    tags: [place.name, ...(record ? [record.name, ...(record.aliases || [])] : []), ...place.tags],
    illustrated: isFeaturedMapPlace(place),
  };
});

export const shopDistricts = [...new Set(shopLandmarks.map(place => place.district))]
  .sort((a, b) => a.localeCompare(b, 'ko'));

export function findShopLandmark(id: string) {
  return shopLandmarks.find(place => place.id === id || place.placeId === id);
}

export function hasShopCoordinates(place: ShopAttraction): place is ShopAttraction & ShopLandmark {
  return place.latitude != null && Number.isFinite(place.latitude)
    && place.longitude != null && Number.isFinite(place.longitude);
}

export function restaurantsForShopLandmark(place: ShopAttraction, limit = 500): ShopRestaurant[] {
  if (hasShopCoordinates(place)) return restaurantsNear(place.latitude, place.longitude, limit);
  // Illustration x/y is not geographic data. With no verified location, show
  // restaurants in the same district without inventing a distance or ordering.
  return restaurants.filter(restaurant => restaurant.district === place.district)
    .slice(0, limit).map(restaurant => ({ ...restaurant, distance: null }));
}

export function hotelOffersForShopLandmark(place: ShopAttraction): string[] {
  if (landmarkHotelIds[place.id]) return landmarkHotelIds[place.id];
  if (place.district === '해운대구') return landmarkHotelIds.haeundae;
  if (place.district === '기장군') return landmarkHotelIds.gijang;
  return [];
}
