'use client';

import { useEffect, useRef, useState } from 'react';
import { makeAiRoute } from '@/lib/data';
import { useBuust } from '@/lib/store';
import { BusanMap } from './BusanMap';
import { HomeCatalogSearch } from './DiscoveryScreens';
import { Icon } from './Icon';

export function MapHome({onNavigate}:{onNavigate:(p:string)=>void}){
 const store=useBuust();const [query,setQuery]=useState('');const [prompt,setPrompt]=useState('');const [loading,setLoading]=useState(false);const [suggestions,setSuggestions]=useState(false);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 function ask(value:string){if(loading)return;setLoading(true);timer.current=setTimeout(()=>{store.setCurrentRoute(makeAiRoute(value||'광안리 3시간 코스'));onNavigate('/itinerary/current');},650);}
 return <div className="home-screen"><HomeCatalogSearch query={query} onQueryChange={setQuery} onNavigate={onNavigate}/><div className="home-map-wrap"><BusanMap onSelect={place=>onNavigate(`/places/${place.id}`)} query={query}/></div><div className="home-bottom">{suggestions&&<div className="ai-suggestions glass"><span>이렇게 물어보세요</span>{['광안리 3시간 코스 짜줘','부산 밀면 투어 짜줘','돼지국밥과 시장 산책 코스'].map(p=><button key={p} onClick={()=>ask(p)}>{p}<Icon name="plus" size={13}/></button>)}</div>}<form className="ai-input glass" onSubmit={e=>{e.preventDefault();ask(prompt);}}><button type="button" className="orb-button" aria-label="AI 추천 질문 보기" onClick={()=>setSuggestions(!suggestions)}><span className="ai-orb"/></button><input aria-label="AI에게 일정 요청" placeholder="광안리 3시간 코스 짜줘" value={prompt} onChange={e=>setPrompt(e.target.value)} disabled={loading}/><button className="ai-send" aria-label="AI 코스 만들기" disabled={loading}><Icon name={loading?'clock':'travel'} size={18}/></button></form></div></div>
}
