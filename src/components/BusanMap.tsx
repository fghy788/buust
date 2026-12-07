'use client';
import { memo, useId, useMemo, useRef, useState, type PointerEvent } from 'react';
import dynamic from 'next/dynamic';
import type { Itinerary, Place } from '@/lib/types';
import { findPlace } from '@/lib/data';
import { isFeaturedMapPlace, selectMapPlaces } from '@/lib/map-places';
import { Icon } from './Icon';
import { MAX_MAP_ZOOM } from '@/lib/map-config';
import { getMapNation } from '@/lib/map-nations';
import { mapLabelName } from '@/lib/map-label';
import './flat-map-density.css';

const coast='M85 4 315 0 365 41 422 30 447 67 495 65 523 106 561 122 568 172 542 195 552 227 509 249 502 285 465 295 454 325 420 333 405 362 360 353 344 379 306 374 294 413 263 433 250 459 215 455 197 486 172 479 155 516 116 507 91 476 78 427 45 386 58 340 31 282 48 220 28 158 49 111 40 68Z';
const Terrain=memo(function Terrain({id}:{id:string}){
 const nodes=Array.from({length:19},(_,row)=>Array.from({length:19},(_,col)=>{const x=col*34+Math.sin(row*1.7+col*.8)*11;const y=row*34+Math.cos(col*1.3+row)*8;const peak=Math.max(0,Math.sin(col*.76)*Math.cos(row*.74))*19;return [Number(x.toFixed(3)),Number((y-peak).toFixed(3))]}));
 const triangles=[];for(let r=0;r<18;r++)for(let c=0;c<18;c++){const a=nodes[r][c],b=nodes[r][c+1],d=nodes[r+1][c],e=nodes[r+1][c+1];triangles.push(<g key={`${r}-${c}`}><polygon points={[a,b,d].map(p=>p.join(',')).join(' ')} fill={(r+c)%4===0?'#ffffff38':'#ffffff09'}/><polygon points={[b,d,e].map(p=>p.join(',')).join(' ')} fill={(r*c)%5===0?'#ffffff40':'#7665ba06'}/></g>)}
 return <><defs><linearGradient id={`${id}-land`} x1="0" y1="1" x2="1" y2="0"><stop stopColor="#c4c0ed"/><stop offset=".3" stopColor="#e5b5e1"/><stop offset=".62" stopColor="#aaa9ee"/><stop offset="1" stopColor="#b9dbeb"/></linearGradient><radialGradient id={`${id}-pink`}><stop stopColor="#f486cb" stopOpacity=".85"/><stop offset="1" stopColor="#e883d8" stopOpacity="0"/></radialGradient><radialGradient id={`${id}-blue`}><stop stopColor="#79cef0"/><stop offset="1" stopColor="#b3dceb" stopOpacity="0"/></radialGradient><clipPath id={`${id}-clip`}><path d={coast}/><path d="m289 444 44-5 40 22-4 37-36 27-39-29-11-25Z"/></clipPath></defs><path d={coast} fill="#b9bfde" opacity=".3" transform="translate(0 9)"/><path d={coast} fill={`url(#${id}-land)`} stroke="#fff" strokeWidth="2"/><path d="m289 444 44-5 40 22-4 37-36 27-39-29-11-25Z" fill="#b7cdec" stroke="white"/><g clipPath={`url(#${id}-clip)`}><ellipse cx="190" cy="380" rx="185" ry="210" fill={`url(#${id}-pink)`}/><ellipse cx="445" cy="235" rx="200" ry="200" fill={`url(#${id}-blue)`}/><g stroke="#ffffffb0" strokeWidth=".8">{triangles}</g><g fill="none" stroke="#ffffff90" strokeWidth="3"><path d="m64 166 87 32 59 71 91 40 31 53 75-7 84-80 39-83"/><path d="m152 475 52-92 6-114 47-85 62-91"/></g><g fontSize="13" fill="#756e9690" fontWeight="600" letterSpacing="3"><text x="105" y="300">북구</text><text x="169" y="433">중구</text><text x="77" y="452">서구</text><text x="360" y="285">수영구</text><text x="426" y="198">해운대구</text><text x="440" y="110">기장군</text></g></g><g stroke="#ffffff80" fill="none"><path d="M110 548c130-30 207 73 382-65"/><path d="M180 578c130-40 190 40 350-40"/></g></>
});
export type BusanMapProps={selected?:string;onSelect?:(place:Place)=>void;filter?:string;query?:string;small?:boolean;/** Round 11: a recommended route drawn over the 3D map (map x/y per stop). */route?:{x:number;y:number}[]|null;/** Round 13: the route's line colour (a featured course's own colour). */routeColor?:string;/** Round 13: a featured course's name tag was tapped on the map. */onCourse?:(id:string)=>void};
const OrbitBusanMap=dynamic(()=>import('./OrbitBusanMap'),{ssr:false,loading:()=> <div className="busan-map map-loading" role="status">부산 지도를 불러오고 있어요.</div>});
export function BusanMap(props:BusanMapProps){return <OrbitBusanMap {...props}/>;}
export function FlatBusanMap({selected,onSelect,filter='추천',query='',small=false}:BusanMapProps){
 const id=useId().replace(/:/g,'');const [zoom,setZoom]=useState(1);const [pan,setPan]=useState({x:0,y:0});const drag=useRef<{x:number;y:number;px:number;py:number;moved:boolean}|null>(null);const points=useRef(new Map<number,{x:number;y:number}>());const pinch=useRef<{distance:number;zoom:number}|null>(null);const host=useRef<HTMLDivElement>(null);
 const shown=useMemo(()=>selectMapPlaces(query,filter),[query,filter]);
 function boundPan(value:{x:number;y:number},level=zoom){const width=host.current?.clientWidth||360,height=host.current?.clientHeight||480;const limitX=Math.max(180,width*level*.55),limitY=Math.max(170,height*level*.55);return{x:Math.max(-limitX,Math.min(limitX,value.x)),y:Math.max(-limitY,Math.min(limitY,value.y))};}
 function changeZoom(value:number){const next=Math.max(.85,Math.min(MAX_MAP_ZOOM,value));setZoom(next);setPan(current=>boundPan(current,next));}
 function down(e:PointerEvent<HTMLDivElement>){if((e.target as HTMLElement).closest('button'))return;points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,px:pan.x,py:pan.y,moved:false};if(points.current.size===2){const [a,b]=[...points.current.values()];pinch.current={distance:Math.hypot(a.x-b.x,a.y-b.y),zoom};}}
 function move(e:PointerEvent<HTMLDivElement>){if(!points.current.has(e.pointerId))return;points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch.current&&points.current.size===2){const [a,b]=[...points.current.values()];changeZoom(pinch.current.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,pinch.current.distance));return;}if(drag.current){const d=drag.current;d.moved=true;setPan(boundPan({x:d.px+e.clientX-d.x,y:d.py+e.clientY-d.y}));}}
 function up(e:PointerEvent<HTMLDivElement>){points.current.delete(e.pointerId);pinch.current=null;drag.current=null;}
 return <div ref={host} className={`busan-map flat-map-density ${small?'is-small':''}`} data-detail={zoom>=1.6} data-zoom={zoom.toFixed(2)} aria-label="부산 관광지 지도" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={e=>{e.stopPropagation();changeZoom(zoom*Math.exp(-e.deltaY*.0015));}}>
  <div className="map-ocean-label">BUSAN COAST</div>
  <div className="map-world" style={{transform:`translate(${pan.x}px,${pan.y}px) scale(${zoom})`}}>
   <svg className="map-terrain" viewBox="0 0 600 650" aria-hidden="true"><Terrain id={id}/></svg>
   {shown.map(p=>{const featured=isFeaturedMapPlace(p);return <button key={p.id} className={`landmark ${featured?'flat-featured':'flat-pin'} ${selected===p.id?'is-selected':''}`} style={{left:`${p.x/6}%`,top:`${p.y/6.5}%`,transform:`translate(-50%,${featured?'-70%':'-50%'}) scale(${1/zoom})`}} onClick={()=>onSelect?.(p)} aria-label={`${p.name} 정보 보기`} title={p.name}>
    {featured?<img src={p.image} alt="" draggable="false"/>:<span className="flat-pin-dot" aria-hidden="true"/>}
    <span className="landmark-label">{mapLabelName(p.name)}</span>
    <span className="landmark-flag" role="img" aria-label={`${getMapNation(p).label} 국기 · 데모`} data-country-flag={getMapNation(p).flag}>{getMapNation(p).flag}</span>
   </button>})}
  </div>
  <span className="map-north">N<span>⌃</span></span>
  <div className="map-zoom glass"><button aria-label="지도 확대" disabled={zoom>=MAX_MAP_ZOOM} onClick={()=>changeZoom(zoom*1.25)}><Icon name="plus" size={18}/></button><button aria-label="지도 축소" disabled={zoom<=.85} onClick={()=>changeZoom(zoom/1.25)}><Icon name="minus" size={18}/></button><button aria-label="지도 위치 초기화" onClick={()=>{setZoom(1);setPan({x:0,y:0});}}><Icon name="locate" size={17}/></button></div>
  {shown.length===0&&<p className="map-empty glass">찾는 장소가 없어요.<br/>다른 이름으로 검색해보세요.</p>}
  <small className="map-disclaimer">관광지 탐색용 일러스트 지도</small>
 </div>
}
export function RouteMap({route,compact=false,className=''}:{route:Itinerary;compact?:boolean;className?:string}){
 const id=useId().replace(/:/g,''); const stops=route.stops.map((s,i)=>({s,p:findPlace(s.placeId),i}));
 const positions=stops.map((_,i)=>({x:60+i*(260/Math.max(1,stops.length-1)),y:i%2===0?128:74}));
 return <div className={`route-map ${compact?'route-map-compact':''} ${className}`} role="img" aria-label={`${route.title}: ${route.stops.map(s=>s.name).join(' → ')}`}><svg viewBox="0 0 380 210" aria-hidden="true"><defs><linearGradient id={`${id}-route`}><stop stopColor="#ea5fc8"/><stop offset=".5" stopColor="#9b6de1"/><stop offset="1" stopColor="#58b9e5"/></linearGradient><pattern id={`${id}-grid`} width="35" height="30" patternUnits="userSpaceOnUse"><path d="m0 0 35 30M35 0 0 30M0 0h35v30H0Z" stroke="#ffffffaa" strokeWidth=".7" fill="none"/></pattern></defs><path d="M0 0h380v92l-40 24-50-10-35 35-61-3-42 28-43-10L70 191H0Z" fill="#e0d7f2"/><path d="M0 0h380v92l-40 24-50-10-35 35-61-3-42 28-43-10L70 191H0Z" fill={`url(#${id}-grid)`}/><path d={positions.map((p,i)=>`${i?'L':'M'}${p.x},${p.y}`).join(' ')} fill="none" stroke="white" strokeWidth="7"/><path d={positions.map((p,i)=>`${i?'L':'M'}${p.x},${p.y}`).join(' ')} fill="none" stroke={`url(#${id}-route)`} strokeWidth="3.5" strokeLinecap="round"/>{stops.map(({s,p},i)=><g key={s.id}><ellipse cx={positions[i].x} cy={positions[i].y+6} rx="23" ry="7" fill="#9c8abd24"/><image href={p?.image||'/assets/landmarks/gwangalli.webp'} x={positions[i].x-30} y={positions[i].y-51} width="60" height="60"/><rect x={positions[i].x-48} y={positions[i].y+14} width="96" height="23" rx="11.5" fill="#ffffffdd"/><text x={positions[i].x} y={positions[i].y+29} textAnchor="middle" fill="#33303d" fontSize="10" fontWeight="600">{mapLabelName(s.name).replace(' 산책','').replace(' 포토스팟','').slice(0,10)}</text></g>)}<text x="352" y="24" fill="#8a829d" fontSize="10">N ↑</text></svg><span className="route-map-caption">랜드마크를 따라, 나만의 부산</span></div>
}
