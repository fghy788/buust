'use client';

import { useState } from 'react';
import { discountPercent, findProduct, travelRoutes } from '@/lib/data';
import { celebrityDetails } from '@/lib/celebrity-courses';
import { mintAddress, shortKey } from '@/lib/solana-demo';
import { useBuust } from '@/lib/store';
import { nationByCode, profileNations } from '@/lib/map-nations';
import { routeShareStats, shareImpact } from '@/lib/share-impact';
import { formatLikes, travelUgc } from '@/lib/ugc-posts';
import type { Itinerary, Profile } from '@/lib/types';
import { RouteMap } from './BusanMap';
import { Icon } from './Icon';
import { MyBusanConquest } from './MyBusanConquest';
import { RouteDeleteButton } from './RouteDeleteButton';
import { RouteSnapshot } from './RouteSnapshot';
import { FlagIcon } from './MapOccupation';
import { SnsFeed, UgcByline, UgcSource, UgcText } from './SocialUgc';
import { TravelCurrentRoute } from './TravelCurrentRoute';
import { TravelPassEntry } from './TravelPass';
import './explore.css';

type ScreenProps = { onNavigate: (path: string) => void };
export { LandmarkShopScreen as ShopScreen } from './LandmarkShop';
export { CelebrityCoursesScreen as CoursesScreen } from './CelebrityCourses';

function Avatar({ route, small = false }: { route: Itinerary; small?: boolean }) {
  return <span className={`ex-avatar ${small ? 'ex-avatar-small' : ''}`}>
    {route.avatar.startsWith('/') || route.avatar.startsWith('http')
      ? <img src={route.avatar} alt="" /> : route.avatar || route.author.slice(0, 1)}
  </span>;
}

function TravelCard({ route, onNavigate }: { route: Itinerary } & ScreenProps) {
  const { likedRouteIds, toggleLike, setCurrentRoute } = useBuust();
  const liked = likedRouteIds.includes(route.id);
  const post = travelUgc[route.id];
  const likes = (post?.likes ?? 0) + (liked ? 1 : 0);
  const { shares, followers } = routeShareStats(route.id);
  const follow = () => {
    setCurrentRoute({ ...route, id: `my-${route.id}`, source: 'saved', stops: route.stops.map(stop => ({ ...stop, productIds: [...stop.productIds] })) });
    onNavigate('/itinerary/current');
  };
  return <article className="ex-post glass" aria-label={`${route.author}님이 올린 ${route.title}`}>
    <div className="ex-post-head">
      {post ? <UgcByline post={post} /> : <span className="ex-post-author"><Avatar route={route} small />{route.author}</span>}
      {post && <UgcSource post={post} />}
    </div>
    <button className="ex-travel-map has-snapshot" onClick={() => onNavigate(`/travel/${route.id}`)} aria-label={`${route.author}의 ${route.title} 상세 보기, ${route.stops.length}곳 · ${route.duration}`}>
      <RouteSnapshot route={route} />
    </button>
    <button className="ex-travel-title" onClick={() => onNavigate(`/travel/${route.id}`)}><h3>{route.title}</h3></button>
    {post ? <UgcText post={post} lines={3} /> : <p className="ex-post-review">{route.review}</p>}
    {route.followed && celebrityDetails[route.followed] && <button className="ex-followed" onClick={() => onNavigate(`/courses/${route.followed}`)}><Icon name="pin" size={11} />{celebrityDetails[route.followed].artist} 코스</button>}
    <div className="ex-post-stats">
      <button className={`ex-post-like ${liked ? 'ex-liked' : ''}`} onClick={() => toggleLike(route.id)} aria-pressed={liked} aria-label={`${route.title} 좋아요 ${likes}개${liked ? ', 좋아요 취소' : ''}`}><Icon name="heart" size={15} /><b>{formatLikes(likes)}</b></button>
      <button className="ex-post-share" onClick={() => onNavigate(`/share/${route.id}`)} aria-label={`${route.title} SNS에 공유하기, 지금까지 ${shares}회 공유`}><Icon name="share" size={14} />공유 <b>{shares.toLocaleString('ko-KR')}</b></button>
      <span className="ex-post-followers"><Icon name="user" size={13} />따라간 여행자 <b>{followers.toLocaleString('ko-KR')}명</b></span>
    </div>
    <button className="btn btn-primary ex-post-follow" onClick={follow}><Icon name="travel" size={15} />이 길 따라가기</button>
  </article>;
}

/** Travel tab: how far shared routes spread in the last week. Demo figures. */
function ShareImpactBand() {
  const top = nationByCode(shareImpact.topNation);
  return <section className="ex-impact glass" aria-label="지난 7일 SNS 공유 현황">
    <div className="ex-impact-head"><span><Icon name="share" size={14} />지난 7일 SNS 공유</span><span className="ugc-demo">DEMO</span></div>
    <div className="ex-impact-stats">
      <p><b>{shareImpact.weekShares.toLocaleString('ko-KR')}회</b><small>루트 공유</small></p>
      <p><b>{shareImpact.followers.toLocaleString('ko-KR')}명</b><small>공유 보고 따라 온 여행자</small></p>
      <p><b className="ex-impact-nation">{top && <FlagIcon nation={top} size={16} />}{top?.label}</b><small>공유 1위 나라</small></p>
    </div>
  </section>;
}

export function TravelScreen({ onNavigate }: ScreenProps) {
  const [filter, setFilter] = useState('추천');
  const { likedRouteIds } = useBuust();
  const shown = filter === '좋아요' ? travelRoutes.filter(route => likedRouteIds.includes(route.id))
    : filter === '바다 산책' ? travelRoutes.filter(route => /바다|해변|광안|해운대|민락/.test(`${route.title} ${route.tags.join(' ')}`)) : travelRoutes;
  return <div className="page-content ex-screen ex-travel">
    <TravelCurrentRoute onNavigate={onNavigate} />
    <ShareImpactBand />
    <SnsFeed onNavigate={onNavigate} />
    <div className="ex-section-heading"><div><p className="ex-overline">TRAVELER’S ROUTES</p><h2>여행자가 남긴 길</h2></div><span>SNS에 올린 여행 루트</span></div>
    <div className="ex-chips" aria-label="여행자 루트 필터">{['추천', '바다 산책', '좋아요'].map(label => <button key={label} className={`pill ${filter === label ? 'ex-chip-active' : ''}`} aria-pressed={filter === label} onClick={() => setFilter(label)}>{label === '좋아요' && <Icon name="heart" size={13} />}{label}</button>)}</div>
    {shown.length ? <div className="ex-post-list">{shown.map(route => <TravelCard key={route.id} route={route} onNavigate={onNavigate} />)}</div> : <div className="empty-state ex-empty"><Icon name="heart" size={28} /><h3>마음에 드는 길을 모아보세요</h3><p>루트의 하트를 누르면 여기에 모아둘게요.</p><button className="btn" onClick={() => setFilter('추천')}>추천 루트 보기</button></div>}
    <p className="ex-footnote">여행자 루트와 후기, 공유 수치는 시연용 콘텐츠입니다.</p>
  </div>;
}

export function MyScreen({ onNavigate }: ScreenProps) {
  const { profile, setProfile, balance, walletConnected, connectWallet, topUp, tickets, savedRoutes, setCurrentRoute } = useBuust();
  const [ticketFilter, setTicketFilter] = useState<'available' | 'used'>('available');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Profile>(profile);
  const [walletNotice, setWalletNotice] = useState('');
  const shownTickets = tickets.filter(ticket => ticket.status === ticketFilter);
  const openSaved = (route: Itinerary) => { setCurrentRoute(route); onNavigate('/itinerary/current'); };
  const openProfile = () => { setDraft(profile); setEditing(true); };
  const saveProfile = () => { if (!draft.name.trim()) return; setProfile({ ...draft, name: draft.name.trim() }); setEditing(false); };
  return <div className="page-content ex-screen ex-my">
    <div className="ex-profile"><div className="ex-profile-avatar"><img src="/assets/brand/symbol-lift.png" alt="" /></div><div><p className="ex-tag">MY BUUST</p><h1>{profile.name}님의 부산</h1><p>{profile.nation} · {profile.language}</p></div><button className="icon-button glass" onClick={openProfile} aria-label="프로필 수정"><Icon name="edit" size={17} /></button></div>
    {editing && <form className="glass ex-profile-form" onSubmit={e => { e.preventDefault(); saveProfile(); }}><label>이름<input value={draft.name} maxLength={16} onChange={e => setDraft({ ...draft, name: e.target.value })} required /></label><div className="ex-form-columns"><label>국가<select value={draft.nation} onChange={e => setDraft({ ...draft, nation: e.target.value })}>{(profileNations.includes(draft.nation) ? profileNations : [draft.nation, ...profileNations]).map(nation => <option key={nation}>{nation}</option>)}</select></label><label>언어<select value={draft.language} onChange={e => setDraft({ ...draft, language: e.target.value })}>{['한국어', 'English', '日本語'].map(language => <option key={language}>{language}</option>)}</select></label></div><p className="ex-footnote">국가는 지도에서 「내 나라」가 되어, 그 나라 방문 기록과 할인에 쓰여요. 화면은 한국어로 제공됩니다.</p><div className="ex-form-actions"><button type="button" className="btn" onClick={() => setEditing(false)}>취소</button><button className="btn btn-primary" type="submit">저장</button></div></form>}
    <TravelPassEntry onNavigate={onNavigate} />
    <MyBusanConquest onNavigate={onNavigate} />
    <section className="ex-wallet-card glass"><div className="ex-wallet-top"><span><Icon name="wallet" size={17} />Buust Wallet</span><span className="ex-demo-badge">DEMO</span></div><div className="ex-wallet-balance">{balance.toFixed(3)} <span>SOL</span></div><p>가볍게 준비하고, 여행에만 집중하세요.</p><div className="ex-wallet-actions">{!walletConnected ? <button className="btn btn-primary" onClick={() => { connectWallet(); setWalletNotice('데모 지갑이 연결됐어요.'); }}>데모 지갑 연결</button> : <span className="ex-connected"><Icon name="check" size={15} />데모 지갑 연결됨</span>}<button className="btn glass" onClick={() => { topUp(); setWalletNotice('데모 잔액 1 SOL을 추가했어요.'); }}><Icon name="plus" size={15} />1 SOL 충전</button></div>{walletNotice && <p className="ex-wallet-notice" role="status">{walletNotice}</p>}</section>
    <div className="ex-profile-stats"><div><strong>{savedRoutes.length}</strong><span>저장한 일정</span></div><div><strong>{tickets.filter(ticket => ticket.status === 'available').length}</strong><span>보유 이용권</span></div><div><strong>{tickets.filter(ticket => ticket.status === 'used').length}</strong><span>사용한 이용권</span></div></div>
    <div className="ex-section-heading"><h2>나의 NFT 이용권</h2><span className="ex-nft-net"><i className="ex-sol" aria-hidden="true"><b /><b /><b /></i>Solana · 데모</span></div>
    <div className="ex-ticket-tabs glass"><button className={ticketFilter === 'available' ? 'ex-tab-active' : ''} onClick={() => setTicketFilter('available')}>사용 가능 <span>{tickets.filter(t => t.status === 'available').length}</span></button><button className={ticketFilter === 'used' ? 'ex-tab-active' : ''} onClick={() => setTicketFilter('used')}>사용 완료 <span>{tickets.filter(t => t.status === 'used').length}</span></button></div>
    <div className="ex-ticket-list">{shownTickets.map(ticket => { const product = findProduct(ticket.productId); if (!product) return null; return <button className="ex-ticket-card glass" key={ticket.id} onClick={() => onNavigate(`/my/tickets/${ticket.id}`)}><span className="ex-ticket-art"><img src={product.image} alt="" /><b>NFT</b></span><div><span>{product.kind} · {product.district}</span><h3>{product.merchant}</h3><p>{product.title}</p>{ticket.booking && <small>{ticket.booking.date} · {ticket.booking.guests}명</small>}<small className="ex-ticket-mint"><code>{shortKey(mintAddress(ticket.id))}</code> · 양도 불가</small></div>{discountPercent(product) > 0 && <em className="ex-ticket-off" aria-label={`${discountPercent(product)}% 할인`}><b>{discountPercent(product)}%</b>할인</em>}<Icon name="chevron-right" size={18} /></button>; })}</div>
    {!shownTickets.length && <div className="ex-empty ex-ticket-empty"><Icon name="ticket" size={28} /><h3>{ticketFilter === 'available' ? '다음 여행을 준비해볼까요?' : '아직 사용한 이용권이 없어요'}</h3><p>{ticketFilter === 'available' ? '구매한 이용권이 이곳에 모여요.' : '매장에서 사용한 이용권과 후기를 확인해요.'}</p>{ticketFilter === 'available' && <button className="btn" onClick={() => onNavigate('/shop')}>혜택 둘러보기</button>}</div>}
    <div className="ex-section-heading"><h2>저장한 일정</h2><span>{savedRoutes.length}개</span></div>
    {savedRoutes.length ? <div className="ex-saved-list">{savedRoutes.map(route => <article className="ex-saved-route glass" key={route.id}><button className="ex-saved-preview" onClick={() => openSaved(route)}><RouteMap route={route} compact /></button><div><button onClick={() => openSaved(route)}><h3>{route.title}</h3></button><p>{route.stops.length}곳 · {route.duration}</p><div className="ex-saved-actions"><button className="ex-share-link" onClick={() => onNavigate(`/share/${route.id}`)}><Icon name="share" size={14} />루트 공유하기</button><RouteDeleteButton routeId={route.id} title={route.title} /></div></div></article>)}</div> : <button className="ex-save-prompt glass" onClick={() => onNavigate('/courses')}><span className="ex-prompt-icon"><Icon name="bookmark" size={22} /></span><span><strong>마음에 드는 코스를 담아보세요</strong><small>나만의 부산 여행이 시작되는 곳</small></span><Icon name="chevron-right" size={17} /></button>}
    <p className="ex-footnote">데모 지갑과 이용권입니다. 실제 자산은 이동하지 않습니다.<br />저장한 내용은 이 브라우저에서 유지됩니다.</p>
  </div>;
}
