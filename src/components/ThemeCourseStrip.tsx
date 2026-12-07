'use client';

import { courseStanding } from '@/lib/course-standing';
import { FEATURED_COURSES } from '@/lib/featured-courses';
import { nationForProfile } from '@/lib/map-nations';
import { useBuust } from '@/lib/store';
import { Icon } from './Icon';
import { FlagIcon } from './MapOccupation';
import './social-ugc.css';

/** Round 16: the five themed courses on the course tab, with the leading nation and its synergy discount. */
export function ThemeCourseStrip({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { profile, ready } = useBuust();
  // ?nation= is read on the client only, so wait for the store before marking your own nation.
  const mine = ready ? nationForProfile(profile.nation).code : null;
  return <section className="theme-strip" aria-labelledby="theme-strip-title">
    <div className="sns-feed-head">
      <div><h2 id="theme-strip-title">테마 코스 A~E</h2><p>코스를 가장 많이 걸은 나라가 시너지 할인을 받아요</p></div>
      <span className="ugc-demo">데모</span>
    </div>
    <div className="theme-strip-list">
      {FEATURED_COURSES.map(course => {
        const { leader } = courseStanding(course);
        const leading = leader.nation.code === mine;
        const href = `/?course=${course.id}`;
        return <a key={course.id} href={href} className={`theme-row glass ${leading ? 'is-mine' : ''}`} style={{ ['--course' as string]: course.color }}
          onClick={event => { event.preventDefault(); onNavigate(href); }} aria-label={`${course.letter} ${course.title}, ${course.days} 약 ${course.hours}시간, 1위 ${leader.nation.label} ${leader.discount}% 할인${leading ? ', 내 나라 할인 중' : ''}`}>
          <span className="theme-letter">{course.letter}</span>
          <span className="theme-name"><strong>{course.title}</strong><small>{course.area} · {course.days} 약 {course.hours}시간</small></span>
          <span className="theme-leader"><FlagIcon nation={leader.nation} size={18} /><span>1위</span><b>{leader.discount}%</b></span>
          {leading ? <span className="theme-mine">할인 중</span> : <Icon name="chevron-right" size={15} />}
        </a>;
      })}
    </div>
  </section>;
}
