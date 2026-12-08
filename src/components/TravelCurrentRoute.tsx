'use client';

import { useState } from 'react';
import { AI_DEMO_QUESTIONS, answerFor } from '@/lib/ai-answers';
import { useBuust } from '@/lib/store';
import { travelDemoRoute } from '@/lib/travel-demo';
import { nationByCode } from '@/lib/map-nations';
import { RouteSnapshot } from './RouteSnapshot';
import { Icon } from './Icon';
import { FlagIcon } from './MapOccupation';
import { RouteCostSummary } from './RouteCostSummary';
import './travel-current-route.css';

// Round 20: the same prepared answers as the map's AI bar; the first four as examples.
const suggestions = AI_DEMO_QUESTIONS.slice(0, 4);

export function TravelCurrentRoute({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { ready, currentRoute, setCurrentRoute, saveRoute } = useBuust();
  const [prompt, setPrompt] = useState('');

  function ask(value: string) {
    const clean = value.trim().slice(0, 160);
    if (!ready || !clean) return;
    setCurrentRoute(answerFor(clean));
    onNavigate('/itinerary/current');
  }

  if (!ready) return <section className="travel-current-loading glass" role="status"><span className="ai-orb" />내 루트를 불러오고 있어요.</section>;

  if (currentRoute) return <section className="travel-current glass" aria-labelledby="travel-current-heading">
    <div className="travel-current-heading"><div><span className="ex-tag">MY CURRENT ROUTE</span><h1 id="travel-current-heading">현재 내 루트</h1></div><span className="travel-current-count">{currentRoute.stops.length}곳 · {currentRoute.duration}</span></div>
    <button className="travel-current-map has-snapshot" onClick={() => onNavigate('/itinerary/current')} aria-label="현재 내 루트 상세 보기"><RouteSnapshot route={currentRoute} size="hero" /></button>
    <div className="travel-current-info"><h2>{currentRoute.title}</h2><p>{currentRoute.stops.map(stop => stop.name).join(' → ')}</p></div>
    <RouteCostSummary route={currentRoute} inset />
    <div className="travel-current-actions"><button className="btn btn-primary" onClick={() => onNavigate('/itinerary/current')}><Icon name="edit" size={16} />이어서 코스 짜기</button><button className="btn glass" aria-label="현재 내 루트 공유하기" onClick={() => {const id = saveRoute(currentRoute); if (id) onNavigate(`/share/${id}`);}}><Icon name="share" size={16} />공유</button></div>
  </section>;

  const demo = travelDemoRoute;
  const japan = nationByCode('JP');
  return <>
    {demo && <section className="travel-current travel-demo glass" aria-labelledby="travel-demo-heading">
      <div className="travel-current-heading"><div><span className="ex-tag">SAMPLE ROUTE</span><h1 id="travel-demo-heading">{demo.title}</h1></div><span className="travel-current-count">{demo.stops.length}곳 · {demo.duration}</span></div>
      <button className="travel-current-map has-snapshot" onClick={() => { setCurrentRoute(demo); onNavigate('/itinerary/current'); }} aria-label={`${demo.title}으로 시작하기`}><RouteSnapshot route={demo} size="hero" /></button>
      <div className="travel-current-info"><p className="travel-demo-by"><img src={demo.avatar} alt="" />Yuki{japan && <FlagIcon nation={japan} size={14} />}<span>{demo.subtitle}</span><span className="travel-demo-badge">데모</span></p><p>{demo.stops.map(stop => stop.name).join(' → ')}</p></div>
      <div className="travel-current-actions"><button className="btn btn-primary" onClick={() => { setCurrentRoute(demo); onNavigate('/itinerary/current'); }}><Icon name="travel" size={16} />이 일정으로 시작</button></div>
    </section>}
    <section className="travel-ai glass" aria-labelledby="travel-ai-heading">
      <div className="travel-ai-heading"><span className="ai-orb" /><div><span className="ex-tag">PLAN WITH BUUST</span><h1 id="travel-ai-heading">AI 일정 만들기</h1></div></div>
      <div className="travel-ai-greeting"><span>Buust AI</span><p>바다 산책부터 맛집 투어까지,<br />어떤 부산을 만나고 싶으세요?</p></div>
      <div className="travel-ai-examples" aria-label="AI 일정 질문 예시"><span>이렇게 물어보세요</span>{suggestions.map(text => <button key={text} type="button" onClick={() => ask(text)}><Icon name="sparkles" size={14} /><span>{text}</span></button>)}</div>
      <form className="travel-ai-input glass" onSubmit={event => {event.preventDefault(); ask(prompt);}}><input aria-label="AI에게 일정 요청" placeholder="가고 싶은 곳, 여행 시간을 입력하세요" value={prompt} maxLength={160} onChange={event => setPrompt(event.target.value)} onKeyDown={event => {if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault();}} /><button type="submit" aria-label="AI 일정 만들기" disabled={!prompt.trim()}><Icon name="travel" size={18} /></button></form>
      <p className="travel-ai-note">지역·테마에 맞춘 데모 추천 · 받은 일정은 자유롭게 바꿀 수 있어요.</p>
    </section>
  </>;
}
