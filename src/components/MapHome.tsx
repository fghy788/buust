'use client';

import { useEffect, useRef, useState } from 'react';
import { makeAiRoute } from '@/lib/data';
import { addMapPlaceToItinerary } from '@/lib/map-itinerary';
import { nationFill, nationForProfile, type MapNation } from '@/lib/map-nations';
import { formatVisitors, getOccupation, josa, sharePercent, standingAt, withCheckin } from '@/lib/occupation';
import { findShopLandmark } from '@/lib/shop-landmarks';
import { useBuust } from '@/lib/store';
import type { Place } from '@/lib/types';
import { BusanMap } from './BusanMap';
import { HomeCatalogSearch } from './DiscoveryScreens';
import { Icon } from './Icon';
import { FlagIcon, myNationLine } from './MapOccupation';
import './map-place-preview.css';

export function MapHome({ onNavigate }: { onNavigate: (path: string) => void }) {
  const store = useBuust();
  const [query, setQuery] = useState('');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState(false);
  const [selected, setSelected] = useState<Place | null>(null);
  const [notice, setNotice] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function ask(value: string) {
    if (loading) return;
    setLoading(true);
    timer.current = setTimeout(() => {
      store.setCurrentRoute(makeAiRoute(value || '광안리 3시간 코스'));
      onNavigate('/itinerary/current');
    }, 650);
  }
  function selectPlace(place: Place) { setSelected(place); setNotice(''); setSuggestions(false); }
  function closePreview() {
    setSelected(null); setNotice('');
    document.querySelector<HTMLElement>('.orbit-stage')?.focus({ preventScroll: true });
  }
  function addPlace() {
    if (!selected || !store.ready) return;
    const result = addMapPlaceToItinerary(store.currentRoute, selected, store.profile);
    if (result.status === 'duplicate') { setNotice('이미 내 일정에 담긴 장소예요.'); return; }
    if (result.status === 'full') { setNotice('한 일정에는 최대 24곳까지 담을 수 있어요.'); return; }
    store.setCurrentRoute(result.route);
    setNotice('내 일정에 45분 방문으로 담았어요.');
  }
  const mine = nationForProfile(store.profile.nation);
  function checkIn() {
    if (!selected || !store.ready || !store.checkIn(selected.id)) return;
    const after = standingAt(withCheckin(getOccupation(selected), mine, 1), mine);
    setNotice(after.leading && after.margin <= 1 ? `${josa(mine.label, '이', '가')} 이곳을 차지했어요!` : `${mine.label}에 방문 1명을 더했어요.`);
  }
  const added = Boolean(selected && store.currentRoute?.stops.some(stop => stop.placeId === selected.id));
  const full = (store.currentRoute?.stops.length || 0) >= 24;

  return <div className="home-screen">
    <HomeCatalogSearch query={query} onQueryChange={value => { setQuery(value); setSelected(null); setNotice(''); }} onNavigate={onNavigate} />
    <div className={`home-map-wrap${selected ? ' has-place-preview' : ''}`}>
      <BusanMap selected={selected?.id} onSelect={selectPlace} query={query} />
      {selected && <MapPlacePreview place={selected} added={added} full={full} ready={store.ready} notice={notice}
        mine={mine} checkedIn={store.checkins.includes(selected.id)} onCheckIn={checkIn}
        onClose={closePreview} onAdd={addPlace} onDetails={() => onNavigate(`/places/${selected.id}`)} onItinerary={() => onNavigate('/itinerary/current')}
        onShop={shopId => onNavigate(`/shop/near/${shopId}`)} />}
    </div>
    <div className="home-bottom">
      {suggestions && <div className="ai-suggestions glass"><span>이렇게 물어보세요</span>{['광안리 3시간 코스 짜줘', '부산 밀면 투어 짜줘', '돼지국밥과 시장 산책 코스'].map(value => <button key={value} onClick={() => ask(value)}>{value}<Icon name="plus" size={13} /></button>)}</div>}
      <form className="ai-input glass" onSubmit={event => { event.preventDefault(); ask(prompt); }}>
        <button type="button" className="orb-button" aria-label="AI 추천 질문 보기" onClick={() => setSuggestions(!suggestions)}><span className="ai-orb" /></button>
        <input aria-label="AI에게 일정 요청" placeholder="광안리 3시간 코스 짜줘" value={prompt} onChange={event => setPrompt(event.target.value)} disabled={loading} />
        <button className="ai-send" aria-label="AI 코스 만들기" disabled={loading}><Icon name={loading ? 'clock' : 'travel'} size={18} /></button>
      </form>
    </div>
  </div>;
}

function MapPlacePreview({ place, added, full, ready, notice, mine, checkedIn, onCheckIn, onClose, onAdd, onDetails, onItinerary, onShop }: {
  place: Place; added: boolean; full: boolean; ready: boolean; notice: string; mine: MapNation; checkedIn: boolean; onCheckIn: () => void;
  onClose: () => void; onAdd: () => void; onDetails: () => void; onItinerary: () => void; onShop: (shopId: string) => void;
}) {
  const preview = useRef<HTMLElement>(null);
  // Your own check-in counts for your nation (demo).
  const occupation = withCheckin(getOccupation(place), mine, checkedIn ? 1 : 0);
  const { nation, challenger } = occupation;
  const shop = findShopLandmark(place.id);
  useEffect(() => { preview.current?.focus({ preventScroll: true }); }, [place.id]);
  return <article ref={preview} className="map-place-preview glass" data-place-id={place.id} tabIndex={-1} aria-label={`${place.name} 미리보기`} onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); onClose(); } }}>
    <button className="map-preview-close icon-button" aria-label="장소 미리보기 닫기" onClick={onClose}><Icon name="close" size={16} /></button>
    <div className="map-preview-intro">
      <div className="map-preview-art"><img src={place.image} alt="" width={58} height={58} /></div>
      <div><span>{place.district} · {place.category}</span><h2>{place.name}</h2><p>{place.description}</p></div>
    </div>
    <button className="map-preview-occupation" disabled={!shop} onClick={() => shop && onShop(shop.id)}
      aria-label={`누적 방문 ${occupation.total.toLocaleString('ko-KR')}명. 1위 ${nation.label}, 2위 ${challenger.nation.label}, ${occupation.gap}명 차이. ${nation.label} 여행자에게 ${occupation.discount}% 할인 NFT, 남은 ${occupation.remaining}장.${shop ? ' 샵에서 보기' : ''}`}>
      <span className="map-occupation-text">
        <span className="map-occupation-head"><strong><FlagIcon nation={nation} size={16} />{josa(nation.label, '이', '가')} 1위 · 방문 {sharePercent(occupation.lead, occupation.total)}%</strong>
          <span>누적 {formatVisitors(occupation.total)}명</span></span>
        <span className="map-occupation-share" aria-hidden="true">{occupation.visitors.map(item => <i key={item.nation.code} style={{ flexGrow: item.visitors, background: nationFill(item.nation, mine.code) }} />)}</span>
        <span className="map-occupation-ranks">{occupation.visitors.slice(1, 3).map((item, index) => <span key={item.nation.code}>{index + 2}위 <FlagIcon nation={item.nation} size={12} /> {item.nation.label} {sharePercent(item.visitors, occupation.total)}%</span>)}</span>
        <small>{nation.label} 여행자는 {occupation.discount}% 추가 할인 NFT · 남은 {occupation.remaining}장</small>
      </span>
      {shop && <Icon name="chevron-right" size={13} />}
    </button>
    <div className="map-preview-checkin">
      <button disabled={!ready || checkedIn} onClick={onCheckIn}><Icon name={checkedIn ? 'check' : 'pin'} size={13} />{checkedIn ? '방문 인증 완료' : `여기 왔어요 · ${mine.label} +1`}</button>
      <span><FlagIcon nation={mine} size={13} /><span>{myNationLine(occupation, mine)}</span></span>
    </div>
    <div className="map-preview-actions">
      <button className="btn" onClick={onDetails}>자세히 보기 <Icon name="arrow-right" size={14} /></button>
      <button className="btn btn-primary" disabled={!ready || added || full} onClick={onAdd}><Icon name={added ? 'check' : 'plus'} size={15} />{added ? '일정에 담김' : full ? '일정 24곳까지' : '일정에 추가'}</button>
    </div>
    {added && <div className="map-preview-saved"><span role="status">{notice || '내 일정에 담긴 장소예요.'}</span><button onClick={onItinerary}>일정 보기 <Icon name="chevron-right" size={12} /></button></div>}
    {!added && notice && <p className="map-preview-notice" role="status">{notice}</p>}
  </article>;
}
