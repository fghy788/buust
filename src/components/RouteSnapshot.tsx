'use client';

import { useId } from 'react';
import { findPlace } from '@/lib/data';
import { isFeaturedMapPlace, mapAttractions } from '@/lib/map-places';
import type { Itinerary, Place } from '@/lib/types';
import './route-snapshot.css';

/**
 * Round 18: a traveller's route shown like a running app's share photo: the
 * photo they took on the way fills the card, and the route itself is only a
 * glowing line with the landmarks on it (no map underneath) in the corner.
 * Photos are the app's existing place photos, standing in for the traveller's.
 */
const travellerPhotos: Record<string, string> = {
  'yuna-gwangalli': '/assets/photos/gallery/gwangalli/01.webp',
  'haru-haeundae': '/assets/photos/places/songjeong.jpg',
  'minji-gamcheon': '/assets/photos/gallery/gamcheon/03.webp',
  'leo-nampo': '/assets/photos/gallery/yongdusan/01.webp',
  'soyeon-gijang': '/assets/photos/gallery/gijang/02.webp',
  'jun-songjeong': '/assets/photos/gallery/haeundae/02.webp',
};

const placeById = new Map(mapAttractions.map(place => [place.id, place]));
const lookup = (id: string): Place | undefined => placeById.get(id) ?? findPlace(id);

export function snapshotPhoto(route: Itinerary): string {
  if (travellerPhotos[route.id]) return travellerPhotos[route.id];
  if (route.image && !route.image.includes('/placeholders/')) return route.image;
  const last = [...route.stops].reverse().map(stop => lookup(stop.placeId)).find(place => place?.photo);
  return last?.photo ?? '/assets/photos/places/gwangalli.jpg';
}

type Point = { x: number; y: number };
/** Fit the stops into a w×h box, keeping the real map shape (north stays up). */
function fit(points: Point[], w: number, h: number, pad: number): Point[] {
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 1), spanY = Math.max(maxY - minY, 1);
  const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY, 4);
  const offX = (w - spanX * scale) / 2, offY = (h - spanY * scale) / 2;
  return points.map(p => ({ x: offX + (p.x - minX) * scale, y: offY + (p.y - minY) * scale }));
}

/** A walked line, not a ruler line: each leg bows a little, alternating sides, with a small wobble. */
function walkedPath(points: Point[]): string {
  if (points.length < 2) return '';
  let d = `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len, bow = Math.min(len * .22, 14) * (i % 2 ? 1 : -1);
    const c1 = { x: a.x + dx * .3 + nx * bow, y: a.y + dy * .3 + ny * bow };
    const c2 = { x: a.x + dx * .7 + nx * bow * .6 - ny * 3, y: a.y + dy * .7 + ny * bow * .6 + nx * 3 };
    d += ` C${c1.x.toFixed(1)},${c1.y.toFixed(1)} ${c2.x.toFixed(1)},${c2.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
  }
  return d;
}

/** The route line with landmark art on it, drawn on nothing (for overlaying a photo). */
export function RouteTrace({ route, width = 120, height = 96 }: { route: Itinerary; width?: number; height?: number }) {
  const id = useId().replace(/:/g, '');
  const stops = route.stops.map(stop => ({ stop, place: lookup(stop.placeId) })).filter((item): item is { stop: typeof item.stop; place: Place } => !!item.place);
  if (!stops.length) return null;
  // Successive stops at the same spot (e.g. 해운대 beach, then its night view) share one mark.
  const unique = stops.filter((item, index) => index === 0 || item.place.id !== stops[index - 1].place.id);
  const art = width > 120 ? 30 : 26;
  const points = fit(unique.map(item => ({ x: item.place.x, y: item.place.y })), width, height, art * .62);
  const path = walkedPath(points);
  return <svg className="rs-trace" viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-line`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffd2ef" /><stop offset=".5" stopColor="#ffffff" /><stop offset="1" stopColor="#c9ecff" /></linearGradient>
      <filter id={`${id}-glow`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    </defs>
    {path && <>
      <path d={path} fill="none" stroke="#2a1b3a" strokeOpacity=".35" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 1.2)" />
      <path d={path} fill="none" stroke={`url(#${id}-line)`} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${id}-glow)`} />
    </>}
    {unique.map(({ stop, place }, index) => {
      const p = points[index];
      const featured = isFeaturedMapPlace(place) || !place.image.includes('/placeholders/');
      const end = index === unique.length - 1;
      return <g key={stop.id}>
        <circle cx={p.x} cy={p.y} r={index === 0 || end ? 3.2 : 2.4} fill={index === 0 ? '#7cf2c0' : end ? '#ff7ac8' : '#fff'} stroke="#fff" strokeWidth="1.2" />
        {featured && <image href={place.image} x={p.x - art / 2} y={p.y - art - 2} width={art} height={art} className="rs-art" />}
      </g>;
    })}
  </svg>;
}

/** Photo card with the route trace in the corner and running-app style stats. */
export function RouteSnapshot({ route, size = 'card', badge }: { route: Itinerary; size?: 'card' | 'hero'; badge?: string }) {
  const hero = size === 'hero';
  const places = new Set(route.stops.map(stop => stop.placeId)).size;
  return <span className={`rs-snapshot ${hero ? 'is-hero' : ''}`}>
    {/* eslint-disable-next-line @next/next/no-img-element -- static place photos, same plain img as the other cards */}
    <img className="rs-photo" src={snapshotPhoto(route)} alt="" loading="lazy" />
    <span className="rs-shade" aria-hidden="true" />
    <span className="rs-brand" aria-hidden="true">BUUST<i>ROUTE</i></span>
    {badge && <span className="rs-badge">{badge}</span>}
    <span className="rs-stats" aria-hidden="true"><b>{places}<small>곳</small></b><span>{route.duration.replace(/^예상\s*/, '')}</span></span>
    <span className="rs-trace-box"><RouteTrace route={route} width={hero ? 168 : 112} height={hero ? 124 : 92} /></span>
  </span>;
}
