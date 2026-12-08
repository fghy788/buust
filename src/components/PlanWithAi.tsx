'use client';

import { useState } from 'react';
import { AI_DEMO_QUESTIONS, answerFor } from '@/lib/ai-answers';
import { useBuust } from '@/lib/store';
import { Icon } from './Icon';
import './travel-current-route.css';

// The same prepared answers as the map's AI bar; the first four as examples.
const suggestions = AI_DEMO_QUESTIONS.slice(0, 4);

/** Courses tab: ask Buust AI for a route; the answer becomes your current trip. */
export function PlanWithAi({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { ready, setCurrentRoute } = useBuust();
  const [prompt, setPrompt] = useState('');

  function ask(value: string) {
    const clean = value.trim().slice(0, 160);
    if (!ready || !clean) return;
    setCurrentRoute(answerFor(clean));
    onNavigate('/itinerary/current');
  }

  return <section className="travel-ai glass" aria-labelledby="travel-ai-heading">
    <div className="travel-ai-heading"><span className="ai-orb" /><div><span className="ex-tag">PLAN WITH BUUST</span><h2 id="travel-ai-heading">AI로 코스 짜기</h2></div></div>
    <div className="travel-ai-greeting"><span>Buust AI</span><p>바다 산책부터 맛집 투어까지,<br />어떤 부산을 만나고 싶으세요?</p></div>
    <div className="travel-ai-examples" aria-label="AI 일정 질문 예시"><span>이렇게 물어보세요</span>{suggestions.map(text => <button key={text} type="button" onClick={() => ask(text)}><Icon name="sparkles" size={14} /><span>{text}</span></button>)}</div>
    <form className="travel-ai-input glass" onSubmit={event => {event.preventDefault(); ask(prompt);}}><input aria-label="AI에게 일정 요청" placeholder="가고 싶은 곳, 여행 시간을 입력하세요" value={prompt} maxLength={160} onChange={event => setPrompt(event.target.value)} onKeyDown={event => {if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault();}} /><button type="submit" aria-label="AI 일정 만들기" disabled={!prompt.trim()}><Icon name="travel" size={18} /></button></form>
    <p className="travel-ai-note">지역·테마에 맞춘 데모 추천 · 받은 일정은 자유롭게 바꿀 수 있어요.</p>
  </section>;
}
