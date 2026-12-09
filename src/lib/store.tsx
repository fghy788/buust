'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { findPlace, findProduct } from './data';
import type { CheckoutItem, Itinerary, Profile, Ticket, TravelPass } from './types';

const STORAGE_KEY = 'buust.client.v1';
const LAMPORTS = 1_000_000_000;
const toLamports = (sol: number) => Math.round(sol * LAMPORTS);
const fromLamports = (lamports: number) => lamports / LAMPORTS;
type DemoState = {
  profile: Profile;
  balance: number;
  walletConnected: boolean;
  tickets: Ticket[];
  savedRoutes: Itinerary[];
  likedRouteIds: string[];
  currentRoute: Itinerary | null;
  checkoutItems: CheckoutItem[];
  checkoutRouteId: string | null;
  /** Sample vouchers are added once, so a used or emptied wallet stays as the user left it. */
  demoTicketsSeeded: boolean;
  /** Places the traveller checked in at (demo): each adds one visit for their nation. */
  checkins: string[];
  /** Yuki's sample check-ins are added once, like the sample vouchers. */
  demoCheckinsSeeded: boolean;
  /** Travel pass: ID check, stay and contact registered once (demo). */
  pass: TravelPass;
};
type PurchaseResult = { ok: boolean; error?: string; ticketIds?: string[] };
type BuustContextValue = DemoState & {
  ready: boolean;
  setProfile: (profile: Profile) => void;
  connectWallet: () => void;
  topUp: () => void;
  toggleLike: (id: string) => void;
  saveRoute: (route: Itinerary) => string | null;
  deleteRoute: (id: string) => void;
  setCurrentRoute: (route: Itinerary | null) => void;
  setCheckoutItems: (items: CheckoutItem[], routeId?: string) => void;
  /** PriceOf gives a voucher's price after your nation's 1위 discount (never above the shop price). */
  purchase: (priceOf?: (productId: string) => number) => PurchaseResult;
  useTicket: (id: string) => boolean;
  rateTicket: (id: string, rating: number, review: string) => boolean;
  resetDemo: () => void;
  checkIn: (placeId: string) => boolean;
  setPass: (pass: TravelPass) => void;
};

// Three sample vouchers so "나의 이용권" is not empty on first visit (demo only).
const demoTickets = (): Ticket[] => [
  { id: 'demo-ticket-cafe', productId: 'cafe-sunset', purchasedAt: '2026-12-05T10:20:00.000Z', status: 'available' },
  { id: 'demo-ticket-dinner', productId: 'seafood-table', purchasedAt: '2026-12-04T09:05:00.000Z', status: 'available', booking: { date: '2026-12-15', guests: 2 } },
  { id: 'demo-ticket-stay', productId: 'ananti-stay', purchasedAt: '2026-12-03T14:40:00.000Z', status: 'available', booking: { date: '2026-12-16', guests: 2 } },
];
// Yuki's pass: the stay matches her sample 아난티 코브 voucher. Contact is a made-up LINE id.
const demoPass = (): TravelPass => ({ verified: true, adult: true, stay: '아난티 코브', stayArea: '부산 기장군', checkIn: '2026-12-16', checkOut: '2026-12-17', contactType: 'LINE', contact: 'yuki.busan' });
export const passContactTypes = ['LINE', 'WhatsApp', 'KakaoTalk', 'WeChat', '이메일', '해외 전화번호'];
// The demo traveller is Yuki from Japan (hidden spots first), so the map reads as a visitor's.
const demoCheckins = (): string[] => ['vb-place-325', 'vb-place-255', 'gamcheon'];
const demoPersona = (profile: Profile): Profile => profile.name === '여행자' && profile.nation === '대한민국' ? initialState().profile : profile;
const initialState = (): DemoState => ({
  profile: { name: 'Yuki', nation: '일본', language: '한국어' },
  balance: 1.5,
  walletConnected: false,
  tickets: demoTickets(),
  savedRoutes: [],
  likedRouteIds: [],
  currentRoute: null,
  checkoutItems: [],
  checkoutRouteId: null,
  demoTicketsSeeded: true,
  checkins: demoCheckins(),
  demoCheckinsSeeded: true,
  pass: demoPass(),
});
const record = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const cleanText = (value: unknown, fallback: string, max = 160) => typeof value === 'string' ? value.trim().slice(0, max) || fallback : fallback;
const safeImage = (value: unknown, fallback: string) => typeof value === 'string' && value.startsWith('/assets/') && !value.includes('..') ? value : fallback;
const safeId = (value: unknown): string => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value) ? value : '';

function sanitizeProfile(value: unknown): Profile {
  const base = initialState().profile;
  if (!record(value)) return base;
  return { name: cleanText(value.name, base.name, 30), nation: cleanText(value.nation, base.nation, 30), language: cleanText(value.language, base.language, 30) };
}
const passDate = (value: unknown, fallback: string) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) ? value : fallback;
function sanitizePass(value: unknown): TravelPass {
  const base = demoPass();
  if (!record(value)) return base;
  const checkIn = passDate(value.checkIn, base.checkIn);
  const checkOut = passDate(value.checkOut, base.checkOut);
  return {
    verified: value.verified === true, adult: value.verified === true && value.adult === true,
    stay: cleanText(value.stay, '', 40), stayArea: cleanText(value.stayArea, '', 40),
    checkIn, checkOut: checkOut < checkIn ? checkIn : checkOut,
    contactType: typeof value.contactType === 'string' && passContactTypes.includes(value.contactType) ? value.contactType : base.contactType,
    contact: cleanText(value.contact, '', 60),
  };
}
function sanitizeBooking(value: unknown): CheckoutItem['booking'] {
  if (!record(value) || typeof value.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.date)) return undefined;
  const [year, month, day] = value.date.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (year < 2020 || year > 2100 || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return undefined;
  if (typeof value.guests !== 'number' || !Number.isInteger(value.guests) || value.guests < 1 || value.guests > 4) return undefined;
  return { date: value.date, guests: value.guests };
}
function sanitizeCheckout(value: unknown): CheckoutItem[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 30).flatMap(item => {
    if (!record(item) || typeof item.productId !== 'string' || !findProduct(item.productId)) return [];
    const booking = sanitizeBooking(item.booking);
    return [{ productId: item.productId, ...(booking ? { booking } : {}) }];
  });
}
function checkoutForRoute(route: Itinerary, previous: CheckoutItem[]): CheckoutItem[] {
  const remaining = route.stops.flatMap(stop => stop.productIds);
  return previous.filter(item => {
    const index = remaining.indexOf(item.productId);
    if (index < 0) return false;
    remaining.splice(index, 1);
    return true;
  });
}
function sanitizeRoute(value: unknown): Itinerary | null {
  if (!record(value) || !safeId(value.id) || !Array.isArray(value.stops)) return null;
  const stops: Itinerary['stops'] = value.stops.slice(0, 24).flatMap((item, index) => {
    if (!record(item) || typeof item.placeId !== 'string') return [];
    const place = findPlace(item.placeId);
    if (!place) return [];
    return [{
      id: safeId(item.id) || `stop-${index}`,
      placeId: place.id,
      name: cleanText(item.name, place.name, 80),
      minutes: typeof item.minutes === 'number' && Number.isFinite(item.minutes) ? Math.min(1440, Math.max(0, Math.round(item.minutes))) : 45,
      note: cleanText(item.note, '', 500),
      productIds: Array.isArray(item.productIds) ? item.productIds.filter((id): id is string => typeof id === 'string' && Boolean(findProduct(id))).slice(0, 6) : [],
    }];
  });
  if (!stops.length) return null;
  const source = ['ai', 'travel', 'course', 'saved'].includes(String(value.source)) ? value.source as Itinerary['source'] : 'saved';
  return {
    id: safeId(value.id), title: cleanText(value.title, '나의 부산 여행', 80), subtitle: cleanText(value.subtitle, '나만의 부산 여행', 160),
    author: cleanText(value.author, '여행자', 30), avatar: cleanText(value.avatar, 'B', 120), nation: cleanText(value.nation, '🇰🇷', 30),
    duration: cleanText(value.duration, '자유 일정', 30), review: cleanText(value.review, '', 1500), source,
    image: safeImage(value.image, findPlace(stops[0].placeId)?.photo || '/assets/photos/places/gwangalli.jpg'),
    tags: Array.isArray(value.tags) ? value.tags.filter((tag): tag is string => typeof tag === 'string').slice(0, 6).map(tag => tag.slice(0, 20)) : [],
    stops,
  };
}
function sanitizeTicket(value: unknown): Ticket | null {
  if (!record(value) || !safeId(value.id) || typeof value.productId !== 'string' || !findProduct(value.productId)) return null;
  if (typeof value.purchasedAt !== 'string' || !Number.isFinite(Date.parse(value.purchasedAt))) return null;
  const status = value.status === 'used' ? 'used' : 'available';
  const booking = sanitizeBooking(value.booking);
  const rating = status === 'used' && typeof value.rating === 'number' && Number.isInteger(value.rating) && value.rating >= 1 && value.rating <= 5 ? value.rating : undefined;
  return { id: safeId(value.id), productId: value.productId, purchasedAt: value.purchasedAt, status,
    ...(booking ? { booking } : {}), ...(rating ? { rating, review: cleanText(value.review, '', 500) } : {}) };
}
function hydrateState(value: unknown): DemoState {
  const base = initialState();
  if (!record(value) || value.version !== 1 || !record(value.state)) return base;
  const data = value.state;
  const stored = Array.isArray(data.tickets) ? data.tickets.slice(0, 300).map(sanitizeTicket).filter((ticket): ticket is Ticket => ticket !== null) : [];
  const tickets = data.demoTicketsSeeded === true ? stored : [...stored, ...demoTickets().filter(sample => findProduct(sample.productId) && !stored.some(ticket => ticket.id === sample.id))];
  const savedRoutes = Array.isArray(data.savedRoutes) ? data.savedRoutes.slice(0, 100).map(sanitizeRoute).filter((route): route is Itinerary => route !== null) : [];
  const currentRoute = sanitizeRoute(data.currentRoute);
  const checkoutRouteId = safeId(data.checkoutRouteId) || null;
  const checkoutSource = checkoutRouteId ? (currentRoute?.id === checkoutRouteId ? currentRoute : savedRoutes.find(route => route.id === checkoutRouteId)) : undefined;
  const checkoutItems = sanitizeCheckout(data.checkoutItems);
  const checkins = Array.isArray(data.checkins) ? [...new Set(data.checkins.map(safeId).filter(Boolean))].slice(0, 300) : [];
  const seeded = data.demoCheckinsSeeded === true;
  return {
    profile: seeded ? sanitizeProfile(data.profile) : demoPersona(sanitizeProfile(data.profile)),
    balance: typeof data.balance === 'number' && Number.isFinite(data.balance) && data.balance >= 0 && data.balance <= 1000 ? fromLamports(toLamports(data.balance)) : base.balance,
    walletConnected: data.walletConnected === true,
    tickets: tickets.filter((ticket, i, all) => all.findIndex(other => other.id === ticket.id) === i),
    savedRoutes: savedRoutes.filter((route, i, all) => all.findIndex(other => other.id === route.id) === i),
    likedRouteIds: Array.isArray(data.likedRouteIds) ? [...new Set(data.likedRouteIds.map(safeId).filter(Boolean))].slice(0, 100) : [],
    currentRoute,
    checkoutItems: checkoutRouteId ? (checkoutSource ? checkoutForRoute(checkoutSource, checkoutItems) : []) : checkoutItems,
    checkoutRouteId: checkoutSource ? checkoutRouteId : null,
    demoTicketsSeeded: true,
    checkins: seeded ? checkins : [...checkins, ...demoCheckins().filter(id => !checkins.includes(id))],
    demoCheckinsSeeded: true,
    pass: 'pass' in data ? sanitizePass(data.pass) : demoPass(),
  };
}
function todayLocal(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
const BuustContext = createContext<BuustContextValue | null>(null);

export function BuustProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(initialState);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  const readyRef = useRef(false);
  const purchaseLock = useRef(false);

  useEffect(() => {
    let recovered = initialState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw && raw.length < 2_000_000) recovered = hydrateState(JSON.parse(raw));
    } catch { /* Disabled storage or an old/corrupt value falls back to the demo defaults. */ }
    stateRef.current = recovered;
    setState(recovered);
    readyRef.current = true;
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, state })); }
    catch { /* The current session remains usable when storage is unavailable. */ }
  }, [state, ready]);

  // Mutations read/write a synchronous ref, so two clicks in one render cannot spend the same cart twice.
  const commit = useCallback((next: DemoState) => {
    stateRef.current = next;
    setState(next);
  }, []);
  const setProfile = useCallback((profile: Profile) => commit({ ...stateRef.current, profile: sanitizeProfile(profile) }), [commit]);
  const connectWallet = useCallback(() => commit({ ...stateRef.current, walletConnected: true }), [commit]);
  const topUp = useCallback(() => {
    const current = stateRef.current;
    commit({ ...current, balance: fromLamports(Math.min(toLamports(1000), toLamports(current.balance) + LAMPORTS)) });
  }, [commit]);
  const toggleLike = useCallback((id: string) => {
    if (!safeId(id)) return;
    const current = stateRef.current;
    const likedRouteIds = current.likedRouteIds.includes(id) ? current.likedRouteIds.filter(value => value !== id) : [...current.likedRouteIds, id];
    commit({ ...current, likedRouteIds });
  }, [commit]);
  const saveRoute = useCallback((route: Itinerary): string | null => {
    const valid = sanitizeRoute(route);
    if (!valid) return null;
    const current = stateRef.current;
    const saved: Itinerary = { ...valid, source: 'saved' };
    commit({ ...current, savedRoutes: [saved, ...current.savedRoutes.filter(item => item.id !== saved.id)].slice(0, 100) });
    return saved.id;
  }, [commit]);
  const deleteRoute = useCallback((id: string) => {
    const current = stateRef.current;
    commit({ ...current, savedRoutes: current.savedRoutes.filter(route => route.id !== id),
      currentRoute: current.currentRoute?.id === id ? null : current.currentRoute,
      checkoutItems: current.checkoutRouteId === id ? [] : current.checkoutItems,
      checkoutRouteId: current.checkoutRouteId === id ? null : current.checkoutRouteId });
  }, [commit]);
  const setCurrentRoute = useCallback((route: Itinerary | null) => {
    const current = stateRef.current, next = sanitizeRoute(route);
    const ownsCheckout = !!current.checkoutRouteId && current.checkoutRouteId === current.currentRoute?.id;
    const keepsCheckout = ownsCheckout && next?.id === current.checkoutRouteId;
    commit({ ...current, currentRoute: next,
      checkoutItems: ownsCheckout ? (keepsCheckout && next ? checkoutForRoute(next, current.checkoutItems) : []) : current.checkoutItems,
      checkoutRouteId: ownsCheckout && !keepsCheckout ? null : current.checkoutRouteId });
  }, [commit]);
  const setCheckoutItems = useCallback((items: CheckoutItem[], routeId?: string) => {
    const current = stateRef.current;
    commit({ ...current, checkoutItems: sanitizeCheckout(items), checkoutRouteId: routeId && current.currentRoute?.id === routeId ? routeId : null });
  }, [commit]);
  const purchase = useCallback((priceOf?: (productId: string) => number): PurchaseResult => {
    if (!readyRef.current) return { ok: false, error: '여행 정보를 불러오고 있어요. 잠시 후 다시 눌러주세요.' };
    if (purchaseLock.current) return { ok: false, error: '결제를 처리하고 있어요.' };
    purchaseLock.current = true;
    try {
      const current = stateRef.current;
      if (!current.walletConnected) return { ok: false, error: '먼저 데모 지갑을 연결해주세요.' };
      if (!current.checkoutItems.length) return { ok: false, error: '선택한 이용권이 없어요.' };
      let total = 0;
      for (const item of current.checkoutItems) {
        const product = findProduct(item.productId);
        if (!product) return { ok: false, error: '이용권 정보를 다시 확인해주세요.' };
        if (product.kind === '숙박권') {
          const booking = sanitizeBooking(item.booking);
          if (!booking || booking.date < todayLocal()) return { ok: false, error: '숙박 날짜와 인원을 선택해주세요. 지난 날짜는 선택할 수 없어요.' };
        }
        const price = priceOf?.(product.id);
        total += toLamports(typeof price === 'number' && Number.isFinite(price) && price >= 0 && price <= product.price ? price : product.price);
      }
      if (total > toLamports(current.balance)) return { ok: false, error: '데모 잔액이 부족해요. 마이에서 데모 SOL을 충전해주세요.' };
      const purchasedAt = new Date().toISOString();
      const added: Ticket[] = current.checkoutItems.map(item => ({
        id: `ticket-${crypto.randomUUID()}`, productId: item.productId, purchasedAt, status: 'available',
        ...(item.booking ? { booking: { ...item.booking } } : {}),
      }));
      commit({ ...current, balance: fromLamports(toLamports(current.balance) - total), tickets: [...added, ...current.tickets], checkoutItems: [], checkoutRouteId: null });
      return { ok: true, ticketIds: added.map(ticket => ticket.id) };
    } finally { purchaseLock.current = false; }
  }, [commit]);
  const useTicket = useCallback((id: string): boolean => {
    const current = stateRef.current;
    if (!current.tickets.some(ticket => ticket.id === id && ticket.status === 'available')) return false;
    commit({ ...current, tickets: current.tickets.map(ticket => ticket.id === id ? { ...ticket, status: 'used' } : ticket) });
    return true;
  }, [commit]);
  const rateTicket = useCallback((id: string, rating: number, review: string): boolean => {
    const current = stateRef.current;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !current.tickets.some(ticket => ticket.id === id && ticket.status === 'used')) return false;
    commit({ ...current, tickets: current.tickets.map(ticket => ticket.id === id ? { ...ticket, rating, review: cleanText(review, '', 500) } : ticket) });
    return true;
  }, [commit]);
  const resetDemo = useCallback(() => commit(initialState()), [commit]);
  const checkIn = useCallback((placeId: string): boolean => {
    const current = stateRef.current;
    if (!safeId(placeId) || !findPlace(placeId) || current.checkins.includes(placeId)) return false;
    commit({ ...current, checkins: [placeId, ...current.checkins].slice(0, 300) });
    return true;
  }, [commit]);
  const setPass = useCallback((pass: TravelPass) => commit({ ...stateRef.current, pass: sanitizePass(pass) }), [commit]);
  const value = useMemo<BuustContextValue>(() => ({ ...state, ready, setProfile, connectWallet, topUp, toggleLike, saveRoute, deleteRoute, setCurrentRoute, setCheckoutItems, purchase, useTicket, rateTicket, resetDemo, checkIn, setPass }), [state, ready, setProfile, connectWallet, topUp, toggleLike, saveRoute, deleteRoute, setCurrentRoute, setCheckoutItems, purchase, useTicket, rateTicket, resetDemo, checkIn, setPass]);
  return <BuustContext.Provider value={value}>{children}</BuustContext.Provider>;
}

export function useBuust(): BuustContextValue {
  const context = useContext(BuustContext);
  if (!context) throw new Error('useBuust must be used within BuustProvider');
  return context;
}
