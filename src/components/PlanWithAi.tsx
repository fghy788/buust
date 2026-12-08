'use client';

import { useEffect, useRef, useState } from 'react';
import { AI_DEMO_QUESTIONS, answerFor } from '@/lib/ai-answers';
import { useBuust } from '@/lib/store';
import { Icon } from './Icon';
import './travel-current-route.css';

// The same prepared answers as the map's AI bar; the first four as examples.
const suggestions = AI_DEMO_QUESTIONS.slice(0, 4);

// The answer is ready at once; for the live demo Buust "thinks" for a few seconds first.
const THINKING_FIRST = '부스트가 코스를 짜고 있어요!';
const THINKING_MIDDLE = [
  '부산 갈매기랑 좋은 곳 이야기해보는 중...',
  '동선이 꼬이지 않게 지도를 펼쳐보는 중...',
  '노을 지는 시간에 맞춰 순서를 맞추는 중...',
  '돼지국밥 한 그릇 하면서 고민하는 중...',
  '현지인 단골집을 슬쩍 물어보는 중...',
];
const THINKING_LAST = '거의 다 됐어요! 코스를 정리하고 있어요';

function pickTwo(items: string[]) {
  const pool = [...items];
  return [0, 1].map(() => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
}

/** Courses tab: ask Buust AI for a route; the answer becomes your current trip. */
export function PlanWithAi({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { ready, setCurrentRoute } = useBuust();
  const [prompt, setPrompt] = useState('');
  const [thinking, setThinking] = useState<{ prompt: string; lines: string[] } | null>(null);
  const [step, setStep] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function ask(value: string) {
    const clean = value.trim().slice(0, 160);
    if (!ready || !clean || thinking) return;
    const lines = [THINKING_FIRST, ...pickTwo(THINKING_MIDDLE), THINKING_LAST];
    const total = 3500 + Math.random() * 1200;
    setThinking({ prompt: clean, lines });
    setStep(0);
    setPrompt('');
    timers.current = [
      ...lines.slice(1).map((_, index) => setTimeout(() => setStep(index + 1), total * (index + 1) / lines.length)),
      setTimeout(() => { setCurrentRoute(answerFor(clean)); onNavigate('/itinerary/current'); }, total),
    ];
  }

  return <section className="travel-ai glass" aria-labelledby="travel-ai-heading" aria-busy={Boolean(thinking)}>
    <div className="travel-ai-heading"><span className="ai-orb" /><div><span className="ex-tag">PLAN WITH BUUST</span><h2 id="travel-ai-heading">AI로 코스 짜기</h2></div></div>
    <div className="travel-ai-greeting"><span>Buust AI</span><p>바다 산책부터 맛집 투어까지,<br />어떤 부산을 만나고 싶으세요?</p></div>
    {thinking
      ? <div className="travel-ai-chat">
        <p className="travel-ai-question">{thinking.prompt}</p>
        <div className="travel-ai-thinking" role="status"><span className="travel-ai-spinner" aria-hidden="true" /><span key={step} className="travel-ai-thinking-text">{thinking.lines[step]}</span></div>
      </div>
      : <div className="travel-ai-examples" aria-label="AI 일정 질문 예시"><span>이렇게 물어보세요</span>{suggestions.map(text => <button key={text} type="button" onClick={() => ask(text)}><Icon name="sparkles" size={14} /><span>{text}</span></button>)}</div>}
    <form className="travel-ai-input glass" onSubmit={event => {event.preventDefault(); ask(prompt);}}><input aria-label="AI에게 일정 요청" placeholder="가고 싶은 곳, 여행 시간을 입력하세요" value={prompt} maxLength={160} disabled={Boolean(thinking)} onChange={event => setPrompt(event.target.value)} onKeyDown={event => {if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault();}} /><button type="submit" aria-label="AI 일정 만들기" disabled={!prompt.trim() || Boolean(thinking)}><Icon name="travel" size={18} /></button></form>
    <p className="travel-ai-note">지역·테마에 맞춘 데모 추천 · 받은 일정은 자유롭게 바꿀 수 있어요.</p>
  </section>;
}
