'use client';

import { useMemo, useState } from 'react';
import { celebrityCourses, celebrityDetails } from '@/lib/celebrity-courses';
import { Icon } from './Icon';
import './celebrity-courses.css';

type CelebrityCoursesScreenProps = { onNavigate: (path: string) => void };
const artistFilters = ['전체', 'NewJeans', '아이유', 'BTS', '스트레이 키즈', '정은지', 'BLACKPINK'];
const btsArtists = new Set(['정국', '지민', '지민·슈가']);

export function CelebrityCoursesScreen({ onNavigate }: CelebrityCoursesScreenProps) {
  const [artist, setArtist] = useState('전체');
  const shown = useMemo(() => celebrityCourses.filter(route => {
    const name = celebrityDetails[route.id].artist;
    return artist === '전체' || (artist === 'BTS' ? btsArtists.has(name) : name === artist);
  }), [artist]);

  return <div className="page-content celebrity-courses-screen">
    <div className="celebrity-heading">
      <p className="eyebrow">THEIR MOMENT, YOUR JOURNEY</p>
      <h1>그들이 남긴 부산,<br />나의 다음 코스로.</h1>
      <p className="celebrity-intro">좋아하는 아티스트의 촬영지부터<br />팬들의 포토스팟까지, 그 장면을 따라 걸어요.</p>
    </div>

    <button className="catalog-banner glass" onClick={() => onNavigate('/courses/food')}><Icon name="food" size={24}/><span><strong>밀면 투어부터 시장 먹방까지</strong><small>부산의 맛을 따라가는 새로운 미식 코스</small></span><Icon name="chevron-right" size={17}/></button>

    <div className="celebrity-filters" aria-label="아티스트별 코스">
      {artistFilters.map(name => <button key={name} className={`pill ${artist === name ? 'is-selected' : ''}`} aria-pressed={artist === name} onClick={() => setArtist(name)}>{name}</button>)}
    </div>

    <div className="celebrity-list-heading"><h2>{artist === '전체' ? '아티스트의 부산을 만나보세요' : `${artist}의 부산 코스`}</h2><span>{shown.length}개 코스</span></div>
    <div className="celebrity-course-list">
      {shown.map((route, index) => {
        const detail = celebrityDetails[route.id];
        return <article className="celebrity-course-card glass" key={route.id}>
          <button className="celebrity-course-open" onClick={() => onNavigate(`/courses/${route.id}`)} aria-label={`${route.title} 코스 상세 보기`}>
            <div className={`celebrity-course-image celebrity-image-${route.id}`}>
              <img src={route.image} alt={`${detail.artist} · ${detail.kind} 코스 대표 이미지`} loading={index < 2 ? 'eager' : 'lazy'} />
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
    <div className="celebrity-editorial-note"><Icon name="info" size={16} /><p>촬영·공연 기록과 팬 테마를 구분해 소개해요.<br />장소를 잇는 동선과 예상 시간은 Buust의 제안입니다.</p></div>
  </div>;
}
