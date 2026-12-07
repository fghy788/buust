'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { courseStanding } from '@/lib/course-standing';
import type { FeaturedCourse } from '@/lib/featured-courses';
import { formatVisitors, josa } from '@/lib/occupation';
import { nationFill, type MapNation } from '@/lib/map-nations';
import type { Place } from '@/lib/types';
import { Icon } from './Icon';
import { FlagIcon } from './MapOccupation';

/**
 * Round 13: the card for a featured course, opened from its name tag on the map
 * (or from the course on a place card). What makes it worth the trip, which
 * foreign nations walk it most and the discount they have won, and the stay and
 * meal on sale along it. All figures are demo content.
 */
export function CourseCard({ course, mine, ready, onClose, onPlace, onStart, onNavigate }: {
  course: FeaturedCourse; mine: MapNation; ready: boolean;
  onClose: () => void; onPlace: (place: Place) => void; onStart: () => void; onNavigate: (path: string) => void;
}) {
  const card = useRef<HTMLElement>(null);
  const standing = courseStanding(course);
  const { leader, nations, deals, places, nearby } = standing;
  const top = nations.slice(0, 3);
  const mineRow = nations.find(item => item.nation.code === mine.code);
  const rows = mineRow && !top.includes(mineRow) ? [...top, mineRow] : top;
  const placeOf = (id: string) => places.find(place => place.id === id);
  useEffect(() => { card.current?.focus({ preventScroll: true }); card.current?.scrollTo({ top: 0 }); }, [course.id]);

  return <article ref={card} className="map-place-preview course-card glass" style={{ '--course': course.color } as CSSProperties} data-course-id={course.id} tabIndex={-1}
    aria-label={`${course.title} 코스`} onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); onClose(); } }}>
    <button className="map-preview-close icon-button" aria-label="코스 카드 닫기" onClick={onClose}><Icon name="close" size={16} /></button>

    <header className="course-head">
      <span className="course-cover" aria-hidden="true"><img src={course.image} alt="" width={58} height={58} /><b>{course.letter}</b></span>
      <div>
        <span className="course-kicker">대표 코스 · {places.length}곳</span>
        <h2>{course.title}</h2>
        <span className="course-meta"><Icon name="clock" size={11} />{course.days} · 약 {course.hours}시간 · {course.best}</span>
      </div>
    </header>

    <p className="course-pitch">{course.pitch}</p>
    <ul className="course-chips">{course.highlights.map(item => <li key={item}>{item}</li>)}</ul>

    {/* The stops in photos, in walking order: tap one to open its place card. */}
    <div className="course-shots">{course.shots.map(([id, src], index) => {
      const place = placeOf(id);
      return <button key={id} disabled={!place} onClick={() => place && onPlace(place)} aria-label={`${place?.name ?? ''} 보기`}>
        <img src={src} alt="" width={84} height={62} loading="lazy" /><span><i>{index + 1}</i>{place?.name.replace(/ \(.+\)$/, '').replace(/ 유원지$/, '')}</span>
      </button>;
    })}</div>

    {/* Who walks this course most (travellers from abroad) and what they have won on it. */}
    {leader && <section className="course-nations" aria-label={`이 코스를 가장 많이 다니는 나라는 ${leader.nation.label}, ${leader.share}%`}>
      <h3>이 코스를 많이 다니는 나라 <small>외국인 여행자 기준</small></h3>
      {/* Round 14: one discount for the whole course, won by first place. */}
      <p className={`course-synergy${leader.nation.code === mine.code ? ' is-mine' : ''}`}>
        <FlagIcon nation={leader.nation} size={18} />
        <span><b>{leader.nation.label} 여행자 코스 시너지 할인 {leader.discount}%</b>
          <small>{places.length}곳 중 {leader.held}곳{nearby > 0 ? `과 주변 명소 ${nearby}곳` : ''}을 점령해, 코스 전체에서 할인돼요</small></span>
      </p>
      <span className="mpp-bar" aria-hidden="true">{nations.map(item => <i key={item.nation.code} style={{ flexGrow: item.visitors, background: item.nation.code === mine.code ? '#e26aba' : nationFill(item.nation) }} />)}</span>
      <ol>{rows.map(item => {
        const rank = nations.indexOf(item) + 1;
        return <li key={item.nation.code} className={item.nation.code === mine.code ? 'is-mine' : undefined}>
          <span className="course-rank">{rank}</span>
          <FlagIcon nation={item.nation} size={16} />
          <strong>{item.nation.label}</strong>
          <span className="course-share">{item.share}%</span>
          {item === leader
            ? <em className="is-open"><Icon name="ticket" size={10} />{item.discount}% 할인 중</em>
            : <em><Icon name="bolt" size={10} />추격 중 · {formatVisitors(item.behind)}명 차</em>}
        </li>;
      })}</ol>
      {mineRow && <p className="course-mine">{mineRow === leader
        ? <>내 나라 {josa(mine.label, '이', '가')} 1위예요. 이 코스 어디서든 {leader.discount}% 할인을 받아요.</>
        : <>내 나라 {mine.label} {nations.indexOf(mineRow) + 1}위 · {formatVisitors(mineRow.behind)}명 더 오면 1위가 되고 할인을 가져와요.</>}</p>}
    </section>}

    {deals.length > 0 && <section className="course-deals" aria-label="이 코스에서 지금 할인 중">
      <h3>지금 할인 중</h3>
      <div className="course-deal-list">{deals.map(deal => <button key={deal.kind} className="course-deal" disabled={!deal.productId} onClick={() => deal.productId && onNavigate(`/shop/${deal.productId}`)}
        aria-label={`${deal.kind} ${deal.name}, ${deal.detail}, ${deal.off}% 할인${deal.productId ? '. 샵에서 보기' : ''}`}>
        <span className="course-deal-art"><img src={deal.image} alt="" width={42} height={42} loading="lazy" /><b>{deal.off}%</b></span>
        <span><small><Icon name={deal.kind === '숙소' ? 'hotel' : 'food'} size={10} />{deal.kind}</small><strong>{deal.name}</strong><span>{deal.detail}</span></span>
      </button>)}</div>
    </section>}

    <div className="map-preview-actions course-actions">
      <button className="btn btn-primary" disabled={!ready} onClick={onStart}><Icon name="courses" size={15} />이 코스로 일정 만들기</button>
    </div>
  </article>;
}
