import type { Itinerary, Place, Profile, Stop } from './types';

type Result = { status: 'added'; route: Itinerary } | { status: 'duplicate' } | { status: 'full' };

/** Append a map selection without replacing the current trip or its vouchers. */
export function addMapPlaceToItinerary(current: Itinerary | null, place: Place, profile: Profile): Result {
  if (current?.stops.some(stop => stop.placeId === place.id)) return { status: 'duplicate' };
  if (current && current.stops.length >= 24) return { status: 'full' };
  const stop: Stop = { id: `visit-${crypto.randomUUID()}`, placeId: place.id, name: place.name, minutes: 45, note: place.description, productIds: [] };
  if (!current) return { status: 'added', route: {
    id: `my-${crypto.randomUUID()}`, title: '나의 부산 여행', subtitle: '직접 고른 관광지를 따라 떠나는 부산 여행',
    author: profile.name, avatar: profile.name.slice(0, 1) || '나', nation: '🌏', duration: '45분', review: '',
    source: 'saved', image: place.photo, tags: ['나만의 코스'], stops: [stop],
  } };
  const match = current.duration.match(/^(예상\s*)?(?:(\d+)시간)?(?:\s*(\d+)분)?$/);
  let duration = current.duration;
  if (match && (match[2] || match[3])) {
    const minutes = Number(match[2] || 0) * 60 + Number(match[3] || 0) + stop.minutes;
    const hours = Math.floor(minutes / 60), remainder = minutes % 60;
    duration = `${match[1] || ''}${hours ? `${hours}시간${remainder ? ` ${remainder}분` : ''}` : `${minutes}분`}`;
  }
  return { status: 'added', route: { ...current, duration, stops: [...current.stops, stop] } };
}
