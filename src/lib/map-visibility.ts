import * as THREE from 'three';
import { isFeaturedMapPlace } from './map-places';
import type { Place } from './types';
import type { MapSprite } from './busan-markers';

export type LocatedPlace = { place: Place; position: THREE.Vector3 };
const primary = ['gwangalli','yongdusan','gamcheon','haeundae','gijang'];
// West Busan also shows from the start: one landmark each for 사상구 (삼락), 강서구 (대저)
// and 북구 (화명수목원), spaced so their art and labels do not pile up.
const overviewExtras = ['vb-place-325','vb-place-1673','vb-place-457'];
const overviewIds = [...primary, ...overviewExtras];

export function mapPriority(place:Place,selectedId?:string) {
  if (place.id===selectedId) return -10;
  const index=overviewIds.indexOf(place.id);
  return index<0 ? isFeaturedMapPlace(place)?10:20 : index;
}

/** Zoom tiers: the overview shows only the core landmarks, larger; zooming in adds more. */
export const OVERVIEW_ZOOM = 1.6;
export const DETAIL_ZOOM = 3.2;
const MID_LANDMARKS = 16;

/** Grid cells are fixed in world space, so the locations never slide to fill gaps. */
export function visibleMapSprites(points:LocatedPlace[],zoom:number,selectedId?:string,searching=false):MapSprite[] {
  const ordered=[...points].sort((a,b)=>mapPriority(a.place,selectedId)-mapPriority(b.place,selectedId));
  const featured=ordered.filter(point=>isFeaturedMapPlace(point.place));
  const overview=zoom<OVERVIEW_ZOOM&&!searching;
  const landmarkLimit=overview?overviewIds.length:zoom<DETAIL_ZOOM&&!searching?MID_LANDMARKS:featured.length;
  const featuredIds=new Set(featured.slice(0,landmarkLimit).map(point=>point.place.id));
  const result:MapSprite[]=[];
  const cells=new Map<string,LocatedPlace[]>();
  // More detailed cells appear on zoom; exactly overlapping places stay grouped.
  const cellSize=zoom<1.6?3.4:zoom<3.2?1.25:zoom<6?.42:.025;
  for (const point of ordered) {
    const selected=point.place.id===selectedId;
    if (featuredIds.has(point.place.id)||selected||(searching&&points.length<=10)) {
      const art=isFeaturedMapPlace(point.place);
      // Name tags sit on the art (round 5), so the art is drawn larger to stay
      // readable around its tag; crowded art shrinks in busan-scene instead.
      const size=art?(overview?84:zoom<DETAIL_ZOOM?78:72):(selected?36:32);
      result.push({id:point.place.id,place:point.place,members:[point.place],position:point.position,width:size,height:size,kind:art?'landmark':'pin'});
    } else if (!overview) {
      // The overview stays clean; other places appear as pins and clusters on zoom.
      const key=`${Math.floor((point.position.x+5)/cellSize)}:${Math.floor((point.position.z+5)/cellSize)}`;
      const cell=cells.get(key)||[];cell.push(point);cells.set(key,cell);
    }
  }
  for (const [cell,members] of cells) {
    if (members.length===1) {
      const point=members[0];
      result.push({id:point.place.id,place:point.place,members:[point.place],position:point.position,width:32,height:32,kind:'pin'});
    } else {
      const position=new THREE.Vector3();members.forEach(point=>position.add(point.position));position.multiplyScalar(1/members.length);
      result.push({id:`cluster:${cellSize}:${cell}`,members:members.map(point=>point.place),position,width:34,height:34,kind:'cluster'});
    }
  }
  // Transparent sprites render by instance order: keep landmark art above small pins.
  return result.sort((a,b)=>Number(a.kind==='landmark')-Number(b.kind==='landmark'));
}
