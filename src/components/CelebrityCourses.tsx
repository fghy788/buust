'use client';

import { useMemo, useState } from 'react';
import { useBuust } from '@/lib/store';
import { celebrityCourses, celebrityDetails } from '@/lib/celebrity-courses';
import { courses } from '@/lib/data';
import { nationByCode } from '@/lib/map-nations';
import { courseUgc } from '@/lib/ugc-posts';
import type { Itinerary } from '@/lib/types';
import { Icon } from './Icon';
import { FlagIcon } from './MapOccupation';
import { PlanWithAi } from './PlanWithAi';
import { UgcByline, UgcSource, UgcText } from './SocialUgc';
import { ThemeCourseStrip } from './ThemeCourseStrip';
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

const postedAgo = ['2시간 전', '5시간 전', '어제', '2일 전', '3일 전', '5일 전', '1주 전', '2주 전'];
const seed = (text: string) => [...text].reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 7);
const count = (value: number) => value >= 1000 ? `${(value / 1000).toFixed(1).replace(/\.0$/, '')}천` : String(value);
const hashtag = (text: string) => `#${text.replace(/[\s·,()]/g, '')}`;
/** Travellers who walked a course (demo, stable per course). */
const courseVisitors = (id: string) => 640 + seed(`${id}:visits`) % 2900;

export function CelebrityCoursesScreen({ onNavigate }: CelebrityCoursesScreenProps) {
  const [artist, setArtist] = useState('전체');
  const { likedRouteIds, toggleLike } = useBuust();
  const shown = useMemo(() => celebrityCourses.filter(route => {
    const name = celebrityDetails[route.id].artist;
    // '전체'에서는 위 추천 코스와 겹치지 않는 코스만, 아티스트를 고르면 그 아티스트의 모든 코스를 보여 준다.
    if (artist === '전체') return !featuredIds.has(route.id);
    return artist === 'BTS' ? btsArtists.has(name) : name === artist;
  }), [artist]);

  return <div className="page-content celebrity-courses-screen">
    <div className="courses-heading">
      <h1>코스</h1>
      <p>AI에게 묻거나 추천 코스에서 골라 떠나요</p>
    </div>

    <PlanWithAi onNavigate={onNavigate} />

    <div className="courses-section-heading">
      <h2>추천 코스</h2>
      <p>부산을 가장 맛있고 설레게 걷는 네 가지 방법</p>
    </div>

    <div className="course-picks" aria-label="추천 코스">
      {featured.map(({ id, label, tag, route }, index) => {
        const post = courseUgc[id];
        // Likes and visitors on each pick (demo numbers, stable per course).
        const liked = likedRouteIds.includes(route.id);
        const likes = (post?.likes ?? 380 + seed(route.id) % 4200) + (liked ? 1 : 0);
        const visitors = courseVisitors(route.id);
        return <article key={id} className="course-pick glass">
        <button type="button" className="course-pick-open" onClick={() => onNavigate(`/courses/${route.id}`)} aria-label={`${label}: ${route.title} 코스 상세 보기`}>
          <span className="course-pick-image">
            <img src={route.image} alt="" loading="eager" />
            <span className="course-pick-tag">{tag}</span>
            <span className="course-pick-index">{String(index + 1).padStart(2, '0')}</span>
          </span>
          <strong>{label}</strong>
        </button>
        {post ? <div className="course-pick-ugc">
          <UgcSource post={post} />
          <UgcByline post={post} compact />
          <UgcText post={post} lines={3} />
        </div> : <span className="course-pick-title">{route.title}</span>}
        <div className="course-pick-social">
          <button type="button" className={`course-pick-like ${liked ? 'is-liked' : ''}`} aria-pressed={liked} aria-label={`${label} 좋아요 ${likes}개${liked ? ', 좋아요 취소' : ''}`} onClick={() => toggleLike(route.id)}><Icon name="heart" size={15} /><b>{likes.toLocaleString('ko-KR')}</b></button>
          <span className="course-pick-visits"><Icon name="user" size={12} /><span><b>{visitors.toLocaleString('ko-KR')}명</b>이 다녀갔어요</span></span>
        </div>
        <span className="course-pick-meta"><span><Icon name="pin" size={12} />{route.stops.length}곳</span><span><Icon name="clock" size={12} />{shortDuration(route)}</span></span>
      </article>; })}
    </div>

    <ThemeCourseStrip onNavigate={onNavigate} />

    <button className="catalog-banner courses-food-banner glass" onClick={() => onNavigate('/courses/food')}><span className="courses-food-icon"><Icon name="food" size={20}/></span><span className="courses-food-copy"><strong>밀면 투어부터 시장 먹방까지</strong><small>부산의 맛을 따라가는 미식 코스 전체 보기</small></span><Icon name="chevron-right" size={17}/></button>

    <section className="courses-more" aria-labelledby="courses-more-title">
      <div className="celebrity-list-heading"><h2 id="courses-more-title">{artist === '전체' ? '아티스트 코스 더 보기' : `${artist}의 부산 코스`}</h2><span>{shown.length}개 코스</span></div>
      <div className="celebrity-filters" aria-label="아티스트별 코스">
        {artistFilters.map(name => <button key={name} className={`pill ${artist === name ? 'is-selected' : ''}`} aria-pressed={artist === name} onClick={() => setArtist(name)}>{name}</button>)}
      </div>
      <div className="celebrity-course-list course-feed">
        {shown.map((route, index) => {
          const detail = celebrityDetails[route.id];
          const order = celebrityCourses.indexOf(route);
          const post = courseUgc[route.id];
          const nation = post ? nationByCode(post.author.nation) : undefined;
          const liked = likedRouteIds.includes(route.id);
          const likes = (post?.likes ?? 380 + seed(route.id) % 4200) + (liked ? 1 : 0);
          const comments = 12 + seed(`${route.id}:c`) % 190;
          const open = () => onNavigate(`/courses/${route.id}`);
          const tags = [...new Set([detail.artist, ...route.stops.map(stop => stop.name)])].slice(0, 4);
          const who = post?.author.name ?? 'Buust';
          return <article className="course-post glass" key={route.id} aria-label={`${who}님의 게시물: ${route.title}`}>
            <header className="course-post-head">
              <span className="course-post-avatar"><img src={post?.author.avatar ?? '/assets/avatars/yuna.svg'} alt="" /></span>
              <span className="course-post-who"><strong>{who}{nation && <FlagIcon nation={nation} size={14} />}</strong><small><Icon name="pin" size={10} />{route.subtitle.split('·')[0].trim()}</small></span>
              <span className="course-post-time">{post?.ago ?? postedAgo[order % postedAgo.length]}</span>
            </header>
            <button className="course-post-media" onClick={open} aria-label={`${route.title} 코스 상세 보기`}>
              <img src={route.image} alt={`${detail.artist} · ${detail.kind} 코스 사진`} loading={index < 1 ? 'eager' : 'lazy'} />
              <span className={`course-post-kind ${detail.kind.includes('팬 테마') ? 'is-fan-theme' : ''}`}>{detail.artist} · {detail.kind}</span>
              <span className="course-post-route"><Icon name="pin" size={11} />{route.stops.length}곳 · {shortDuration(route)}</span>
            </button>
            <div className="course-post-actions">
              <button className={liked ? 'is-liked' : ''} aria-pressed={liked} aria-label={`좋아요 ${likes}개`} onClick={() => toggleLike(route.id)}><Icon name="heart" size={19} /><span>{count(likes)}</span></button>
              <button aria-label={`댓글 ${comments}개, 코스 보기`} onClick={open}><Icon name="comment" size={19} /><span>{comments}</span></button>
              <button className="course-post-open" onClick={open}>코스 보기<Icon name="chevron-right" size={14} /></button>
            </div>
            <div className="course-post-caption">
              {post ? <div className="course-post-ugc"><span className="course-post-ugc-head"><strong>@{post.author.handle}</strong><UgcSource post={post} /></span><UgcText post={post} lines={3} /></div> : <p>{`${route.title} · ${detail.description}`}</p>}
              <div className="course-post-stops" aria-label="이동 경로">{route.stops.map((stop, stopIndex) => <span key={stop.id}>{stopIndex > 0 && <Icon name="chevron-right" size={10} />}{stop.name}</span>)}</div>
              <p className="course-post-tags">{tags.map(hashtag).join(' ')}</p>
            </div>
          </article>;
        })}
      </div>
    </section>
    <div className="celebrity-editorial-note"><Icon name="info" size={16} /><p>촬영·공연 기록과 팬 테마를 구분해 소개해요.<br />게시물과 반응 수는 데모 예시이고, 장소를 잇는 동선과 예상 시간은 Buust의 제안입니다.</p></div>
  </div>;
}
