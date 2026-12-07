'use client';

import { useEffect, useState } from 'react';
import { flagImage, nationFill, type MapNation } from '@/lib/map-nations';
import { josa, sharePercent, standingAt, type Occupation } from '@/lib/occupation';
// Round 16: the LIVE ticker mixes depth races (nation ranking) into the territory news.
import { liveFeed as territoryFeed } from '@/lib/nation-depth';
import { Icon } from './Icon';
import './map-occupation.css';

/** Flag artwork for the demo nations; emoji only for nations without artwork. */
export function FlagIcon({ nation, size = 16 }: { nation: MapNation; size?: number }) {
  const src = flagImage(nation);
  if (!src) return <span className="flag-emoji" aria-hidden="true" style={{ fontSize: size }}>{nation.flag}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="flag-icon" src={src} alt="" width={size} height={Math.round(size * .75)} />;
}

/** Your nation's line: defending first place, or the visits left to take it. */
export function myNationLine(occupation: Occupation, mine: MapNation) {
  const standing = standingAt(occupation, mine);
  return standing.leading
    ? `내 나라가 1위 지키는 중 · 2위와 ${standing.margin.toLocaleString('ko-KR')}명 차`
    : `내 나라 ${mine.label} ${standing.rank}위 · 역전까지 ${standing.margin.toLocaleString('ko-KR')}명`;
}

/**
 * Why a nation holds this landmark, KYRO-style: who leads and by what share,
 * who is chasing, what the leading nation's travellers get, and where your own
 * nation stands. Demo figures.
 */
export function OccupationWhy({ name, occupation, mine }: { name: string; occupation: Occupation; mine: MapNation }) {
  const { nation, total, challenger, gap, discount } = occupation;
  const leadShare = sharePercent(occupation.lead, total) || 1;
  return <div className="occ-why">
    <div className="occ-why-title"><span>{name}</span><small>누적 방문 {total.toLocaleString('ko-KR')}명</small></div>
    <p className="occ-why-head"><FlagIcon nation={nation} size={22} /><span><strong>{josa(nation.label, '이', '가')} 차지한 곳</strong>
      <em>{occupation.lead.toLocaleString('ko-KR')}명 방문 · {sharePercent(occupation.lead, total)}%</em></span></p>
    <ol className="occ-why-rows">{occupation.visitors.slice(0, 3).map((item, index) => {
      const share = sharePercent(item.visitors, total);
      return <li key={item.nation.code} className={item.nation.code === mine.code ? 'is-mine' : undefined}>
        <span className="rank">{index + 1}</span><FlagIcon nation={item.nation} size={14} /><span className="name">{item.nation.label}</span>
        <span className="bar" aria-hidden="true"><i style={{ width: `${Math.max(4, share / leadShare * 100)}%`, background: nationFill(item.nation) }} /></span>
        <span className="pct">{share}%</span>
      </li>;
    })}</ol>
    <p className="occ-why-perk"><Icon name="ticket" size={13} /><span>{nation.label} 여행자는 여기서 <strong>{discount}% 추가 할인</strong></span></p>
    <p className="occ-why-chase"><Icon name="bolt" size={12} /><span>{josa(challenger.nation.label, '이', '가')} {gap.toLocaleString('ko-KR')}명 차이로 추격 중</span></p>
    <p className="occ-why-mine"><FlagIcon nation={mine} size={13} /><span>{myNationLine(occupation, mine)}</span></p>
  </div>;
}

/** Live territory news, like a land-grab game's battle feed (demo narration). */
export function TerritoryTicker() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || territoryFeed.length < 2) return;
    const timer = window.setInterval(() => setIndex(value => (value + 1) % territoryFeed.length), 3800);
    return () => window.clearInterval(timer);
  }, []);
  const event = territoryFeed[index];
  if (!event) return null;
  return <div className="occ-ticker glass" aria-label="실시간 점령 소식 (데모)">
    <span className="occ-live">LIVE</span>
    <span key={event.id} className="occ-ticker-text"><FlagIcon nation={event.nation} size={15} /><span>{event.text}</span></span>
    <span className="occ-when">{event.when}</span>
  </div>;
}
