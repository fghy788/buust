'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { isFeaturedMapPlace, selectMapPlaces } from '@/lib/map-places';
import { createBusanScene, type BusanScene } from '@/lib/busan-scene';
import { FlatBusanMap, type BusanMapProps } from './BusanMap';
import { Icon } from './Icon';
import './orbit-busan-map.css';

export default function OrbitBusanMap({selected,onSelect,filter='추천',query='',small=false}:BusanMapProps) {
  const host = useRef<HTMLDivElement>(null);
  const compass = useRef<HTMLSpanElement>(null);
  const scene = useRef<BusanScene | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const gesture = useRef({x:0,y:0,moved:false,pointers:0});
  const [unavailable,setUnavailable] = useState(false);
  const [ready,setReady] = useState(false);
  const [help,setHelp] = useState(false);
  const shown = useMemo(() => selectMapPlaces(query, filter), [filter,query]);

  useEffect(() => {
    if (!host.current || unavailable) return;
    try {
      const viewer = createBusanScene(host.current,compass.current,()=>setUnavailable(true));
      scene.current = viewer;
      viewer.setMarkers(shown.flatMap(place => {const element=buttons.current.get(place.id);return element?[{place,element}]:[];}));
      setReady(true);
      return () => {viewer.dispose();scene.current=null;};
    } catch {setUnavailable(true);}
    // The scene lives for the map's lifetime. Search only changes marker bindings below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unavailable]);
  useEffect(() => {
    scene.current?.setMarkers(shown.flatMap(place => {const element=buttons.current.get(place.id);return element?[{place,element}]:[];}));
  }, [shown]);

  if (unavailable) return <div className="orbit-fallback"><FlatBusanMap selected={selected} onSelect={onSelect} filter={filter} query={query} small={small}/><span className="map-fallback-note">이 기기에서는 기본 지도로 보여드려요.</span></div>;
  return <div className={`busan-map orbit-map${small?' is-small':''}`} data-ready={ready}>
    <div ref={host} className="orbit-stage" tabIndex={0} role="region" aria-label="부산 3D 관광 지도. 드래그로 회전, 두 손가락 또는 스크롤로 확대. 방향키로 회전, 더하기 빼기로 확대, Home 키로 초기화."
      onPointerDownCapture={event=>{const g=gesture.current;g.pointers++;if(g.pointers===1){g.x=event.clientX;g.y=event.clientY;g.moved=false;}else g.moved=true;}}
      onPointerMoveCapture={event=>{if(Math.hypot(event.clientX-gesture.current.x,event.clientY-gesture.current.y)>7)gesture.current.moved=true;}}
      onPointerUpCapture={()=>{gesture.current.pointers=Math.max(0,gesture.current.pointers-1);}}
      onPointerCancelCapture={()=>{gesture.current.pointers=0;gesture.current.moved=true;}}>
      <div className="orbit-landmarks">{shown.map(place=><button key={place.id} ref={element=>{if(element)buttons.current.set(place.id,element);else buttons.current.delete(place.id);}} className={`orbit-landmark${isFeaturedMapPlace(place)?' is-featured':''}${selected===place.id?' is-selected':''}`} data-place-id={place.id} title={place.name} aria-label={`${place.name} 정보 보기`} onClick={event=>{if(event.detail!==0&&gesture.current.moved)return;onSelect?.(place);}}>
        <span className="orbit-marker-art">{isFeaturedMapPlace(place)?<img src={place.image} alt="" draggable="false" width={60} height={54}/>:<Icon name={place.category==='호텔'?'hotel':place.dataKind==='restaurant'?'food':'pin'} size={25}/>}</span>
        {place.nation&&<span className="orbit-flag" aria-label={`${place.nation} 인기`}>{place.nation}</span>}
        <span className="orbit-landmark-label">{place.name}</span><span className="orbit-anchor"/>
      </button>)}</div>
    </div>
    <div className="orbit-view-label"><span/>3D EXPLORE <b>{shown.length}곳</b></div>
    <button className="orbit-compass glass" onClick={()=>scene.current?.reset()} aria-label="지도를 북쪽 기준으로 초기화"><span ref={compass}>N<span>↑</span></span></button>
    <div className="orbit-rotate glass"><button aria-label="지도 왼쪽으로 회전" onClick={()=>scene.current?.rotate(1)}>↶</button><button aria-label="지도 오른쪽으로 회전" onClick={()=>scene.current?.rotate(-1)}>↷</button></div>
    <div className="orbit-zoom glass"><button aria-label="지도 확대" onClick={()=>scene.current?.zoom(1)}><Icon name="plus" size={18}/></button><button aria-label="지도 축소" onClick={()=>scene.current?.zoom(-1)}><Icon name="minus" size={18}/></button><button aria-label="지도 위치 초기화" onClick={()=>scene.current?.reset()}><Icon name="locate" size={17}/></button></div>
    <div className="orbit-caption"><span>확대하면 장소 이름이 펼쳐져요</span><button aria-label="지도 조작 안내" aria-expanded={help} onClick={()=>setHelp(!help)}><Icon name="info" size={14}/></button></div>
    {help&&<div className="orbit-help glass" role="status"><strong>부산을 원하는 각도로</strong><p>한 손가락 드래그로 회전<br/>두 손가락으로 확대·축소·이동</p><p>확대한 뒤 손을 떼면 이름표를 정리해요.<br/>작은 핀도 눌러서 장소를 확인할 수 있어요.</p><p>마우스 휠로 확대 · 오른쪽 드래그로 이동<br/>방향키로 회전 · + / − 확대 · Home 초기화</p></div>}
    {!ready&&<p className="orbit-loading" role="status">부산 지도를 불러오고 있어요.</p>}
    {ready&&!shown.length&&<p className="map-empty glass">찾는 장소가 없어요.<br/>다른 이름으로 검색해보세요.</p>}
    <small className="orbit-disclaimer">관광지 탐색용 3D 모형 · 실제 지형·축척과 다릅니다</small>
  </div>;
}
