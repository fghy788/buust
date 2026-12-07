'use client';

import { useState } from 'react';
import { nationByCode } from '@/lib/map-nations';
import { formatLikes, productUgc, snsFeed, travelUgc, type UgcPlatform, type UgcPost } from '@/lib/ugc-posts';
import { Icon } from './Icon';
import { FlagIcon } from './MapOccupation';
import './social-ugc.css';

/** Platform glyphs, drawn in line so no brand assets or packages are needed. */
function PlatformGlyph({ platform }: { platform: UgcPlatform }) {
  if (platform === 'Instagram') return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".7" fill="currentColor" /></svg>;
  if (platform === 'X') return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 4h4.2l10.8 16h-4.2L4.5 4Zm14.6 0-5.9 6.7M10.8 13.3 4.9 20" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.6 11.2c-.3-2.6-2-4-4.5-4-2.1 0-3.6 1-4.2 2.6m8.7 1.4c-1.4-.6-3.2-.7-4.6-.3-1.6.4-2.5 1.4-2.4 2.6.1 1.4 1.5 2.2 3.2 2.1 2.4-.2 3.7-2 3.9-5.6m-.1.8c2 .9 2.9 2.4 2.6 4.1-.6 3-3.4 4.8-7.2 4.8-4.6 0-7.6-3-7.6-8.6S7.4 3.4 12 3.4c3.6 0 6 1.6 7 4.6" /></svg>;
}

/** Where the post came from: the platform chip with a small 데모. */
export function UgcSource({ post }: { post: UgcPost }) {
  return <span className={`ugc-source is-${post.platform.toLowerCase()}`}><PlatformGlyph platform={post.platform} />{post.platform === 'Threads' ? '스레드' : post.platform === 'Instagram' ? '인스타그램' : 'X'}<small>데모</small></span>;
}

/** Avatar, name, flag and handle. */
export function UgcByline({ post, compact = false }: { post: UgcPost; compact?: boolean }) {
  const nation = nationByCode(post.author.nation);
  return <span className={`ugc-byline ${compact ? 'is-compact' : ''}`}>
    <img className="ugc-avatar" src={post.author.avatar} alt="" />
    <span className="ugc-who"><strong>{post.author.name}{nation && <FlagIcon nation={nation} size={14} />}</strong><small>@{post.author.handle}{!compact && ` · ${post.ago}`}</small></span>
  </span>;
}

/** The original text, and its Korean meaning behind 「번역 보기」. */
export function UgcText({ post, lines }: { post: UgcPost; lines?: number }) {
  const [open, setOpen] = useState(false);
  return <div className="ugc-text">
    <p lang={post.lang} className={!open && lines ? 'is-clamped' : ''} style={!open && lines ? { WebkitLineClamp: lines } : undefined}>{post.text}</p>
    {open && <p className="ugc-ko" lang="ko"><span>한국어 뜻</span>{post.ko}</p>}
    <button type="button" className="ugc-translate" aria-expanded={open} onClick={event => { event.stopPropagation(); setOpen(value => !value); }}>
      <Icon name="globe" size={12} />{open ? '원문만 보기' : '번역 보기'}
    </button>
  </div>;
}

/** Travel tab card: the traveller's own post in their language; falls back to the stored review. */
export function TravelUgc({ routeId, review }: { routeId: string; review: string }) {
  const post = travelUgc[routeId];
  if (!post) return <p>{review}</p>;
  const nation = nationByCode(post.author.nation);
  return <div className="ugc-travel">
    <span className="ugc-travel-head"><UgcSource post={post} /><small>{nation && <FlagIcon nation={nation} size={13} />}@{post.author.handle} · {post.ago}</small></span>
    <UgcText post={post} lines={3} />
  </div>;
}

/** Product page review: a traveller's post about this kind of voucher, in their language. */
export function ProductUgc({ kind }: { kind: keyof typeof productUgc }) {
  const post = productUgc[kind];
  return <div className="ugc-product glass">
    <span className="ugc-product-head"><UgcByline post={post} /><UgcSource post={post} /></span>
    <UgcText post={post} />
    <span className="ugc-card-likes"><Icon name="heart" size={12} />{formatLikes(post.likes)}</span>
  </div>;
}

function UgcCard({ post, onNavigate }: { post: UgcPost; onNavigate: (path: string) => void }) {
  const open = () => { if (post.href) onNavigate(post.href); };
  return <article className="ugc-card glass" aria-label={`${post.author.name}님의 ${post.platform} 게시물`}>
    <button type="button" className="ugc-card-media" onClick={open} disabled={!post.href} aria-label={`${post.place ?? '게시물'} 보기`}>
      {post.image && <img src={post.image} alt={post.place ? `${post.place} 사진` : ''} loading="lazy" />}
      <UgcSource post={post} />
      {post.place && <span className="ugc-card-place"><Icon name="pin" size={10} />{post.place}</span>}
    </button>
    <div className="ugc-card-body">
      <UgcByline post={post} />
      <UgcText post={post} lines={3} />
      <span className="ugc-card-likes"><Icon name="heart" size={12} />{formatLikes(post.likes)}</span>
    </div>
  </article>;
}

/** 「지금 SNS에 올라온 부산」: a sideways feed of posts in many languages. */
export function SnsFeed({ onNavigate }: { onNavigate: (path: string) => void }) {
  return <section className="sns-feed" aria-labelledby="sns-feed-title">
    <div className="sns-feed-head">
      <div><h2 id="sns-feed-title">지금 SNS에 올라온 부산</h2><p>여행자가 자기 나라 말로 올린 글이에요</p></div>
      <span className="ugc-demo">데모</span>
    </div>
    <div className="sns-feed-track">{snsFeed.map(post => <UgcCard key={post.id} post={post} onNavigate={onNavigate} />)}</div>
  </section>;
}
