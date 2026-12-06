'use client';

import { useMemo, useState } from 'react';
import { celebrityCourses, celebrityDetails } from '@/lib/celebrity-courses';
import { courses } from '@/lib/data';
import type { Itinerary } from '@/lib/types';
import { Icon } from './Icon';
import './celebrity-courses.css';

type CelebrityCoursesScreenProps = { onNavigate: (path: string) => void };
const artistFilters = ['전체', 'NewJeans', '아이유', 'BTS', '스트레이 키즈', '정은지', 'BLACKPINK'];
const btsArtists = new Set(['정국', '지민', '지민·슈가']);

// 추천 코스 상단에 고정으로 보여 줄 네 가지 코스(순서 유지).
const featuredPicks = [
  { id: 'food-gukbap-namgu', label: '국밥투어 코스', tag: '부산 미식' },
  { id: 'newjeanscode', label: '뉴진스 코스', tag: 'NewJeans' },
  { id: 'iu-night', label: '아이유 밤편지 코스', tag: '아이유' },
  { id: 'jk', label: '정국 팬 코스', tag: '정국' },
];
const featuredIds = new Set(featuredPicks.map(pick => pick.id));
const featured = featuredPicks.flatMap(pick => {
  const route = courses.find(item => item.id === pick.id);
  return route ? [{ ...pick, route }] : [];
});
const shortDuration = (route: Itinerary) => route.duration.replace(/^예상\s*/, '');

export function CelebrityCoursesScreen({ onNavigate }: CelebrityCoursesScreenProps) {
  const [artist, setArtist] = useState('전체');
  const shown = useMemo(() => celebrityCourses.filter(route => {
    const name = celebrityDetails[route.id].artist;
    // '전체'에서는 위 추천 코스와 겹치지 않는 코스만, 아티스트를 고르면 그 아티스트의 모든 코스를 보여 준다.
    if (artist === '전체') return !featuredIds.has(route.id);
    return artist === 'BTS' ? btsArtists.has(name) : name === artist;
  }), [artist]);

  return <div className="page-content celebrity-courses-screen">
    <div className="courses-heading">
      <h1>추천 코스</h1>
      <p>부산을 가장 맛있고 설레게 걷는 네 가지 방법</p>
    </div>

    <div className="course-picks" aria-label="추천 코스">
      {featured.map(({ id, label, tag, route }, index) => <button key={id} className="course-pick glass" onClick={() => onNavigate(`/courses/${route.id}`)} aria-label={`${label}: ${route.title} 코스 상세 보기`}>
        <span className={`course-pick-image is-${route.id}`}>
          <img src={route.image} alt="" loading="eager" />
          <span className="course-pick-tag">{tag}</span>
          <span className="course-pick-index">{String(index + 1).padStart(2, '0')}</span>
        </span>
        <span className="course-pick-copy">
          <strong>{label}</strong>
          <span className="course-pick-title">{route.title}</span>
          <span className="course-pick-meta"><span><Icon name="pin" size={12} />{route.stops.length}곳</span><span><Icon name="clock" size={12} />{shortDuration(route)}</span></span>
        </span>
      </button>)}
    </div>

    <button className="catalog-banner courses-food-banner glass" onClick={() => onNavigate('/courses/food')}><span className="courses-food-icon"><Icon name="food" size={20}/></span><span className="courses-food-copy"><strong>밀면 투어부터 시장 먹방까지</strong><small>부산의 맛을 따라가는 미식 코스 전체 보기</small></span><Icon name="chevron-right" size={17}/></button>

    <section className="courses-more" aria-labelledby="courses-more-title">
      <div className="celebrity-list-heading"><h2 id="courses-more-title">{artist === '전체' ? '아티스트 코스 더 보기' : `${artist}의 부산 코스`}</h2><span>{shown.length}개 코스</span></div>
      <div className="celebrity-filters" aria-label="아티스트별 코스">
        {artistFilters.map(name => <button key={name} className={`pill ${artist === name ? 'is-selected' : ''}`} aria-pressed={artist === name} onClick={() => setArtist(name)}>{name}</button>)}
      </div>
      <div className="celebrity-course-list">
        {shown.map((route, index) => {
          const detail = celebrityDetails[route.id];
          return <article className="celebrity-course-card glass" key={route.id}>
            <button className="celebrity-course-open" onClick={() => onNavigate(`/courses/${route.id}`)} aria-label={`${route.title} 코스 상세 보기`}>
              <div className={`celebrity-course-image celebrity-image-${route.id}`}>
                <img src={route.image} alt={`${detail.artist} · ${detail.kind} 코스 대표 이미지`} loading={index < 1 ? 'eager' : 'lazy'} />
              </div>
              <div className="celebrity-course-copy">
                <div className="celebrity-card-labels"><span className="celebrity-artist-name">{detail.artist}</span><span className={`celebrity-kind ${detail.kind.includes('팬 테마') ? 'is-fan-theme' : ''}`}>{detail.kind}</span></div>
                <h3>{route.title}</h3>
                <p className="celebrity-course-area">{route.subtitle}</p>
                <div className="celebrity-course-stops" aria-label="대표 이동 경로">{route.stops.map((stop, stopIndex) => <span className="celebrity-stop" key={stop.id}>{stopIndex > 0 && <Icon name="chevron-right" size={11} />}<span>{stop.name}</span></span>)}</div>
                <div className="celebrity-card-footer"><div><span><Icon name="pin" size={14} />{route.stops.length}곳</span><span><Icon name="clock" size={14} />{route.duration}</span></div><span className="celebrity-open-label">코스 보기<Icon name="chevron-right" size={16} /></span></div>
              </div>
            </button>
          </article>;
        })}
      </div>
    </section>
    <div className="celebrity-editorial-note"><Icon name="info" size={16} /><p>촬영·공연 기록과 팬 테마를 구분해 소개해요.<br />장소를 잇는 동선과 예상 시간은 Buust의 제안입니다.</p></div>
  </div>;
}
