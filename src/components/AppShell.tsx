'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { Icon } from './Icon';

const navigation = [
  { href: '/', segment: null, label: '지도', icon: 'pin' },
  { href: '/shop', segment: 'shop', label: '샵', icon: 'shop' },
  { href: '/travel', segment: 'travel', label: '트래블', icon: 'travel' },
  { href: '/courses', segment: 'courses', label: '코스', icon: 'courses' },
  { href: '/my', segment: 'my', label: '마이', icon: 'user' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const segment = useSelectedLayoutSegment();
  // Screens without their own tab light the tab they belong to (결제 → 샵, 일정 → 트래블); others light none.
  const owner: Record<string, string> = { checkout: 'shop', itinerary: 'travel' };
  const mapped = segment && owner[segment] ? owner[segment] : segment;
  const activeSegment = navigation.some(item => item.segment === mapped) ? mapped : undefined;

  return (
    <div className="desktop-stage">
      <div className="ambient-orb ambient-one" />
      <div className="ambient-orb ambient-two" />
      <aside className="desktop-intro">
        <Link className="desktop-logo" href="/" scroll={false} aria-label="Buust 홈">
          <img src="/assets/brand/logo-lift.png" alt="Buust" />
        </Link>
        <div className="intro-copy">
          <span className="eyebrow">PROMPT. PLAN. PAY.</span>
          <h1>부산 여행을<br />부스트 해보세요</h1>
          <p>가고 싶은 부산을 한 줄로 말해보세요.<br />AI가 코스를 짜고, 에이전틱 페이먼트로<br />식사·카페·숙박 이용권까지 한 번에 결제해요.</p>
          <div className="intro-features">
            <span><Icon name="pin" size={16} />한 줄로 요청하고</span>
            <span><Icon name="sparkles" size={16} />AI로 코스를 짜고</span>
            <span><Icon name="bolt" size={16} />한 번에 결제해요</span>
          </div>
        </div>
        <div className="intro-bottom"><span>BUSAN, AT YOUR PACE.</span><span className="edition">CLIENT PREVIEW · 01</span></div>
      </aside>
      <div className="phone-frame">
        {children}
        <nav className="bottom-nav glass" aria-label="주요 메뉴">
          {navigation.map(item => {
            const active = item.segment === activeSegment;
            return <Link key={item.href} href={item.href} scroll={false} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined}>
              <span><Icon name={item.icon} size={22} /></span><b>{item.label}</b>
            </Link>;
          })}
        </nav>
      </div>
      <div className="desktop-side-note"><span className="vertical-line" /><p>Scroll to explore.<br />Made for your next moment.</p></div>
    </div>
  );
}
