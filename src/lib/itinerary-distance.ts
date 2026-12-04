import { attractions, distanceFrom, normalizeName, restaurants } from './catalog';
import { findPlace } from './data';
import { localMerchants, shopLandmarks } from './shop-catalog';
import type { Product, Stop } from './types';

type Location = { latitude: number; longitude: number; name: string };
type Coordinates = { latitude?: number | null; longitude?: number | null };
export type StopDistance = { originName: string; kilometres: number | null };

function location(record: Coordinates | undefined, name: string): Location | null {
  if (record?.latitude == null || record.longitude == null
    || !Number.isFinite(record.latitude) || !Number.isFinite(record.longitude)) return null;
  return { latitude: record.latitude, longitude: record.longitude, name };
}

export function stopLocation(stop: Stop): Location | null {
  const place = findPlace(stop.placeId);
  const known = location(place, place?.name || stop.name);
  if (known) return known;
  // Explicitly unverified catalog coordinates must stay unknown.
  if (place?.dataKind) return null;
  const exact = attractions.find(item => item.listingKind !== 'article' && normalizeName(item.name) === normalizeName(stop.name));
  if (exact) return location(exact, exact.name);
  // Reuse a named shop reference only when it matches a verified individual place.
  // Multi-place articles and illustration x/y are never distance coordinates.
  const landmark = shopLandmarks.find(item => item.placeId === stop.placeId);
  const reference = landmark && attractions.find(item => item.listingKind !== 'article'
    && item.latitude === landmark.latitude && item.longitude === landmark.longitude);
  return location(reference, reference?.name || stop.name);
}

export function productLocation(product: Product): Location | null {
  const record = restaurants.find(item => item.id === product.catalogId || item.demoProductIds.includes(product.id));
  if (record) return location(record, record.name);
  const merchant = localMerchants.find(item => item.productIds.includes(product.id));
  return location(merchant, merchant?.name || product.merchant);
}

export function distanceToProduct(stop: Stop, product: Product): StopDistance {
  const origin = stopLocation(stop), destination = productLocation(product);
  const distance = origin && destination ? distanceFrom(origin.latitude, origin.longitude, destination) : null;
  return { originName: origin?.name || stop.name, kilometres: distance != null && Number.isFinite(distance) ? distance : null };
}

export function formatStopDistance(kilometres: number | null): string {
  if (kilometres == null || !Number.isFinite(kilometres) || kilometres < 0) return '거리 정보 없음';
  const metres = Math.round(kilometres * 100) * 10;
  if (metres === 0) return '직선 약 10m 이내';
  return metres < 1000 ? `직선 약 ${metres}m` : `직선 약 ${kilometres.toFixed(1)}km`;
}
