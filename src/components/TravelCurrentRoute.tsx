'use client';

import { useState } from 'react';
import { makeAiRoute } from '@/lib/data';
import { useBuust } from '@/lib/store';
import { RouteMap } from './BusanMap';
import { Icon } from './Icon';
import { RouteCostSummary } from './RouteCostSummary';
import './travel-current-route.css';

const suggestions = ['광안리 3시간 코스 짜줘', '부산 밀면 투어 짜줘', '해운대랑 송정 바다 코스 추천해줘'];

export function TravelCurrentRoute({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { ready, currentRoute, setCurrentRoute, saveRoute } = useBuust();
  const [prompt, setPrompt] = useState('');

  function ask(value: string) {
    const clean = value.trim().slice(0, 160);
    if (!ready || !clean) return;
    setCurrentRoute(makeAiRoute(clean));
    onNavigate('/itinerary/current');
  }

  if (!ready) return <section className="travel-current-loading glass" role="status"><span className="ai-orb" />내 루트를 불러오고 있어요.</section>;

  if (currentRoute) return <section className="travel-current glass" aria-labelledby="travel-current-heading">
    <div className="travel-current-heading"><div><span className="ex-tag">MY CURRENT ROUTE</span><h1 id="travel-current-heading">현재 내 루트</h1></div><span className="travel-current-count">{currentRoute.stops.length}곳 · {currentRoute.duration}</span></div>
    <button className="travel-current-map" onClick={() => onNavigate('/itinerary/current')} aria-label="현재 내 루트 상세 보기"><RouteMap route={currentRoute} /></button>
    <div className="travel-current-info"><h2>{currentRoute.title}</h2><p>{currentRoute.stops.map(stop => stop.name).join(' → ')}</p></div>
    <RouteCostSummary route={currentRoute} inset />
    <div className="travel-current-actions"><button className="btn btn-primary" onClick={() => onNavigate('/itinerary/current')}><Icon name="edit" size={16} />이어서 코스 짜기</button><button className="btn glass" aria-label="현재 내 루트 공유하기" onClick={() => {const id = saveRoute(currentRoute); if (id) onNavigate(`/share/${id}`);}}><Icon name="share" size={16} />공유</button></div>
  </section>;

  return <section className="travel-ai glass" aria-labelledby="travel-ai-heading">
    <div className="travel-ai-heading"><span className="ai-orb" /><div><span className="ex-tag">PLAN WITH BUUST</span><h1 id="travel-ai-heading">AI에게 루트 추천받기</h1></div></div>
    <p className="travel-ai-intro">아직 현재 루트가 없어요.<br />가고 싶은 곳과 시간을 알려주세요.</p>
    <div className="travel-ai-greeting"><span>Buust AI</span><p>바다 산책부터 맛집 투어까지,<br />어떤 부산을 만나고 싶으세요?</p></div>
    <div className="travel-ai-examples" aria-label="AI 루트 추천 질문 예시"><span>이렇게 물어보세요</span>{suggestions.map(text => <button key={text} type="button" onClick={() => ask(text)}><Icon name="sparkles" size={14} /><span>{text}</span></button>)}</div>
    <form className="travel-ai-input glass" onSubmit={event => {event.preventDefault(); ask(prompt);}}><input aria-label="AI에게 루트 요청" placeholder="가고 싶은 곳, 여행 시간을 입력하세요" value={prompt} maxLength={160} onChange={event => setPrompt(event.target.value)} onKeyDown={event => {if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault();}} /><button type="submit" aria-label="AI 루트 추천받기" disabled={!prompt.trim()}><Icon name="travel" size={18} /></button></form>
    <p className="travel-ai-note">지역·테마에 맞춘 데모 추천 · 받은 일정은 자유롭게 바꿀 수 있어요.</p>
  </section>;
}
