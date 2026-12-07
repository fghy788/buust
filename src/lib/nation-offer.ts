import { findRestaurant, distanceFrom } from './catalog';
import { discountPercent, findProduct, productsForRestaurant } from './data';
import type { MapNation } from './map-nations';
import { getOccupationById, standingAt, type Occupation } from './occupation';
import { landmarkHotelIds, localMerchants, merchantsNear } from './shop-catalog';
import { findShopLandmark, hasShopCoordinates, restaurantsForShopLandmark, shopLandmarks, type ShopAttraction } from './shop-landmarks';
import type { Product } from './types';

/**
 * Round 16: why a voucher is cheaper for you. Every voucher belongs to one
 * landmark (명소). The nation with the most visitors there wins an extra
 * discount for its travellers on top of the shop's usual price, the same
 * percentage the landmark card shows. Presentation fixtures only.
 */
type Landmarked = { landmark: ShopAttraction; occupation: Occupation };

const landmarks: Landmarked[] = shopLandmarks.flatMap(landmark => {
  const occupation = getOccupationById(landmark.placeId);
  return occupation ? [{ landmark, occupation }] : [];
});
const featured = landmarks.filter(item => item.landmark.illustrated);

function nearest(latitude: number, longitude: number) {
  return featured.filter(item => hasShopCoordinates(item.landmark))
    .map(item => ({ item, distance: distanceFrom(latitude, longitude, item.landmark) }))
    .sort((a, b) => a.distance - b.distance)[0];
}

const productCache = new Map<string, Landmarked | null>();
/** The landmark a voucher's shop belongs to: nearest illustrated landmark, else one in its district. */
export function productLandmark(product: Product, landmarkId?: string): Landmarked | undefined {
  if (landmarkId) {
    const landmark = findShopLandmark(landmarkId);
    const found = landmark && landmarks.find(item => item.landmark.id === landmark.id);
    if (found) return found;
  }
  if (productCache.has(product.id)) return productCache.get(product.id) ?? undefined;
  let result: Landmarked | undefined;
  const hotelKey = Object.keys(landmarkHotelIds).find(key => landmarkHotelIds[key].includes(product.id));
  if (hotelKey) result = landmarks.find(item => item.landmark.id === hotelKey);
  const merchant = localMerchants.find(item => item.productIds.includes(product.id));
  const restaurant = product.catalogId ? findRestaurant(product.catalogId) : undefined;
  const point = merchant ?? (restaurant?.latitude != null && restaurant.longitude != null ? restaurant : undefined);
  if (!result && point) {
    const close = nearest(point.latitude!, point.longitude!);
    if (close && (close.distance <= 6 || close.item.landmark.district === product.district)) result = close.item;
  }
  if (!result) result = featured.filter(item => item.landmark.district === product.district)
    .sort((a, b) => b.occupation.total - a.occupation.total)[0];
  productCache.set(product.id, result ?? null);
  return result;
}

export type NationOffer = Landmarked & {
  mine: MapNation;
  leader: MapNation;
  leading: boolean;
  /** The landmark's 1위 discount, in %. */
  discount: number;
  /** What applies to you now: the discount when your nation leads, else 0. */
  applied: number;
  /** Visits your nation still needs to take first place (0 when leading). */
  behind: number;
  /** Lead over second place when you lead. */
  margin: number;
  /** Price you pay in SOL, rounded to 0.001 like the rest of the app. */
  price: number;
};

export const roundSol = (value: number) => Math.round(value * 1000) / 1000;

export function nationOffer(product: Product, mine: MapNation, landmarkId?: string): NationOffer | undefined {
  const found = productLandmark(product, landmarkId);
  if (!found) return undefined;
  const standing = standingAt(found.occupation, mine);
  const applied = standing.leading ? found.occupation.discount : 0;
  return { ...found, mine, leader: found.occupation.nation, leading: standing.leading, discount: found.occupation.discount, applied,
    behind: standing.leading ? 0 : standing.margin, margin: standing.leading ? standing.margin : 0,
    price: roundSol(product.price * (1 - applied / 100)) };
}

/** Price for you: the shop price minus your nation's 1위 discount, if any. */
export const priceFor = (product: Product, mine: MapNation, landmarkId?: string) => nationOffer(product, mine, landmarkId)?.price ?? product.price;

/** Small neighbourhood shops (식당·카페), not the big hotels. Badge only, no scoring rule. */
export const isAlleyShop = (product: Pick<Product, 'category'>) => product.category !== 'hotel';

/** Biggest 1위 discount any landmark gives today (the shop banner and the map agree on it). */
export const maxLandmarkDiscount = landmarks.reduce((max, item) => Math.max(max, item.occupation.discount), 0);

export type NationDeal = { landmark: ShopAttraction; occupation: Occupation; product: Product; price: number };
const isPhoto = (src: string) => src.startsWith('/assets/photos/');
/** One meal or drink voucher near a landmark, a real photo first. */
function landmarkVoucher(landmark: ShopAttraction): Product | undefined {
  const nearby = hasShopCoordinates(landmark) ? merchantsNear(landmark).flatMap(merchant => merchant.productIds) : [];
  const candidates = [
    ...nearby.flatMap(id => findProduct(id) ?? []),
    ...restaurantsForShopLandmark(landmark, 12).flatMap(restaurant => productsForRestaurant(restaurant.id)),
  ].filter(product => product.kind === '식사권' || product.kind === '음료권');
  return candidates.find(item => isPhoto(item.image)) ?? candidates[0];
}
const dealCache = new Map<string, NationDeal[]>();
/** Vouchers you can get cheaper right now because your nation leads the landmark: one per landmark, biggest discount first. */
export function dealsForNation(mine: MapNation, limit = 8): NationDeal[] {
  const cached = dealCache.get(mine.code);
  if (cached) return cached.slice(0, limit);
  const held = featured.filter(item => item.occupation.nation.code === mine.code)
    .sort((a, b) => b.occupation.discount - a.occupation.discount || b.occupation.total - a.occupation.total);
  const deals = held.flatMap(({ landmark, occupation }) => {
    const product = landmarkVoucher(landmark);
    return product ? [{ landmark, occupation, product, price: roundSol(product.price * (1 - occupation.discount / 100)) }] : [];
  });
  dealCache.set(mine.code, deals);
  return deals.slice(0, limit);
}

/** Round 18: a landmark another nation leads, where the shop's own voucher discount still applies to you. */
export type OpenDeal = { landmark: ShopAttraction; occupation: Occupation; product: Product; base: number; rank: number; behind: number };
const openCache = new Map<string, OpenDeal[]>();
/** Landmarks your nation does not lead but whose vouchers are still discounted for everyone:
 *  closest to your nation taking first place come first, so the list doubles as "where to go next". */
export function openDealsForNation(mine: MapNation, limit = 8): OpenDeal[] {
  const cached = openCache.get(mine.code);
  if (cached) return cached.slice(0, limit);
  const deals = featured.filter(item => item.occupation.nation.code !== mine.code).flatMap(({ landmark, occupation }) => {
    const product = landmarkVoucher(landmark);
    const base = product ? discountPercent(product) : 0;
    if (!product || base <= 0) return [];
    const standing = standingAt(occupation, mine);
    return [{ landmark, occupation, product, base, rank: standing.rank, behind: standing.margin }];
  }).sort((a, b) => a.behind / a.occupation.total - b.behind / b.occupation.total);
  openCache.set(mine.code, deals);
  return deals.slice(0, limit);
}

/** Round 18: your nation's landmarks first (keeping the catalogue order inside each group). */
export function heldFirst<T extends { placeId: string }>(items: readonly T[], mine: MapNation | null): T[] {
  if (!mine) return [...items];
  const held = (item: T) => getOccupationById(item.placeId)?.nation.code === mine.code ? 0 : 1;
  return items.map((item, index) => ({ item, index, key: held(item) })).sort((a, b) => a.key - b.key || a.index - b.index).map(entry => entry.item);
}

/** Sessionstorage hint: the landmark a voucher was opened from, so checkout prices it the same way. */
const HINT_KEY = 'buust.checkout-landmarks';
export function rememberCheckoutLandmark(productId: string, landmarkId?: string) {
  try {
    const hints = JSON.parse(sessionStorage.getItem(HINT_KEY) || '{}') as Record<string, string>;
    if (landmarkId) hints[productId] = landmarkId; else delete hints[productId];
    sessionStorage.setItem(HINT_KEY, JSON.stringify(hints));
  } catch { /* Without storage the voucher's own landmark is used. */ }
}
export function checkoutLandmark(productId: string): string | undefined {
  try {
    const value = (JSON.parse(sessionStorage.getItem(HINT_KEY) || '{}') as Record<string, unknown>)[productId];
    return typeof value === 'string' ? value : undefined;
  } catch { return undefined; }
}
