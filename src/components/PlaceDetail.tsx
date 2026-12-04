'use client';

import { useState } from 'react';
import { findPlace, formatSol, makeAiRoute, products } from '@/lib/data';
import { findAttraction } from '@/lib/catalog';
import { useBuust } from '@/lib/store';
import { AttractionDetail, RestaurantDetail, Sources } from './DiscoveryScreens';
import { EmptyScreen } from './EmptyScreen';
import { Icon } from './Icon';

export function PlaceDetail({id,onNavigate}:{id:string;onNavigate:(p:string)=>void}){
 const store=useBuust();const place=findPlace(id);const [tab,setTab]=useState('소개');if(!place)return <EmptyScreen onNavigate={onNavigate}/>;
 const publicRecord=place.catalogId?findAttraction(place.catalogId):undefined;
 if(place.dataKind==='restaurant')return <RestaurantDetail id={place.catalogId!} onNavigate={onNavigate}/>;
 if(place.dataKind==='public')return <AttractionDetail id={place.catalogId!} onNavigate={onNavigate}/>;
 const heroIds=['yongdusan','gwangalli','gamcheon','haeundae','gijang'];const image=heroIds.includes(id)?`/assets/landmarks/${id}.png`:place.image;
 const nearby=products.filter(p=>p.district===place.district).slice(0,3);const offers=nearby.length?nearby:products.slice(0,3);
 function add(){const r=makeAiRoute(place!.name);if(!r.stops.some(s=>s.placeId===id))r.stops.unshift({id:`stop-${id}`,placeId:id,name:place!.name,minutes:45,note:'꼭 가보고 싶었던 부산의 한 장면.',productIds:[]});store.setCurrentRoute(r);onNavigate('/itinerary/current');}
 return <div className="place-detail"><div className="place-hero"><div className="hero-mesh"/><img src={image} alt={place.name}/><span className="floating-location glass"><Icon name="pin" size={13}/>{place.district}</span></div><section className="place-information glass"><div className="place-title-row"><div><span className="eyebrow">DISCOVER BUSAN</span><h1>{place.name}</h1></div><span className="place-nation">{place.nation}</span></div><p className="muted">{place.district} · {place.tags.join(' · ')}</p><p className="place-description">{place.description}</p>{publicRecord&&<Sources record={publicRecord}/>}<div className="place-gallery"><img src={place.photo} alt={`${place.name} 풍경`}/><img src={id==='yongdusan'?'/assets/photos/places/gwangalli.jpg':'/assets/photos/places/yongdusan.webp'} alt="부산의 또 다른 풍경"/></div><div className="segmented-control">{['소개','포토스팟','주변 혜택'].map(t=><button key={t} className={t===tab?'active':''} onClick={()=>setTab(t)}>{t}</button>)}</div>{tab==='소개'?<div className="place-tab"><h3>머무르고 싶은 부산의 장면</h3><p>{place.description} 천천히 걷고, 나만의 시선으로 오늘의 부산을 담아보세요.</p><div className="nation-benefit"><span>{place.nation}</span><div><strong>{place.nation==='🇯🇵'?'Japan':'Global'} Spot</strong><small>같은 나라 여행자가 사랑하는 장소 · 혜택 예시</small></div><span className="mini-badge">+5%</span></div><div className="section-title"><h3>이곳에서의 순간</h3><small>콘텐츠 예시</small></div><div className="moment-card"><img src={place.photo} alt="여행 기록 예시"/><span><strong>부산을 담은 한 장</strong><small>행사·여행자·셀럽의 기록이 모일 공간</small></span></div></div>:tab==='포토스팟'?<div className="place-tab"><h3>빛이 가장 아름다운 자리</h3><p>해가 지기 전, 풍경이 넓게 보이는 자리에서 한 장. 바다와 건축물이 함께 담기는 구도를 찾아보세요.</p><div className="photo-tip glass"><Icon name="sparkles"/><span>추천 시간 <b>일몰 전후</b><small>촬영 위치 안내 예시</small></span></div></div>:<div className="place-tab"><h3>여행에 작은 즐거움 더하기</h3>{offers.map(p=><button className="nearby-offer" key={p.id} onClick={()=>onNavigate(`/shop/${p.id}`)}><img src={p.image} alt=""/><span><strong>{p.merchant}</strong><small>{p.benefit}</small></span><b>{formatSol(p.price)}<small>SOL</small></b></button>)}</div>}<button className="btn btn-primary wide" onClick={add}>AI 코스에 담기<span className="button-circle"><Icon name="arrow-right" size={17}/></span></button></section></div>
}
