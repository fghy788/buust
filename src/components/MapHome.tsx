'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AI_DEMO_QUESTIONS, answerFor } from '@/lib/ai-answers';
import { addMapPlaceToItinerary } from '@/lib/map-itinerary';
import { nationFill, nationForProfile, type MapNation } from '@/lib/map-nations';
import { getOccupation, josa, sharePercent, standingAt, withCheckin } from '@/lib/occupation';
import { featuredRoute, routeGain, routesThrough, type PlaceRoute } from '@/lib/place-routes';
import { featuredCourse } from '@/lib/featured-courses';
import { findShopLandmark } from '@/lib/shop-landmarks';
import { useMapDeepLink } from '@/lib/map-deep-link';
import { isHiddenPlace } from '@/lib/nation-depth';
import { useBuust } from '@/lib/store';
import type { Place } from '@/lib/types';
import { BusanMap } from './BusanMap';
import { CourseCard } from './CourseCard';
import { HomeCatalogSearch } from './DiscoveryScreens';
import { Icon } from './Icon';
import { FlagIcon } from './MapOccupation';
import './map-place-preview.css';

export function MapHome({ onNavigate }: { onNavigate: (path: string) => void }) {
  const store = useBuust();
  const [query, setQuery] = useState('');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<Place | null>(null);
  const [routeId, setRouteId] = useState<string | null>(null);
  // Round 13: the featured course whose card is open (from its name tag on the map).
  const [courseId, setCourseId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  // Round 16: /?course=featured-e or /?place=<id> starts with that card open (once per address).
  const link = useMapDeepLink();
  const [linked, setLinked] = useState('');
  if (link.key !== linked) {
    setLinked(link.key);
    if (link.course) { setCourseId(link.course.id); setSelected(null); } else if (link.place) { setSelected(link.place); setCourseId(null); }
  }
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const mine = nationForProfile(store.profile.nation);
  // Round 11: the routes through the tapped place; the chosen one is drawn on the map.
  const routes = useMemo(() => selected ? routesThrough(selected, mine.code) : [], [selected, mine.code]);
  const route = routes.find(item => item.id === routeId) ?? routes[0];
  const course = courseId ? featuredCourse(courseId) : undefined;
  const courseRoute = useMemo(() => course ? featuredRoute(course) : undefined, [course]);
  const shown = courseRoute ?? route;
  const routePath = useMemo(() => shown ? shown.stops.map(({ x, y }) => ({ x, y })) : null, [shown]);

  function ask(value: string) {
    if (loading) return;
    setLoading(true);
    timer.current = setTimeout(() => {
      // Round 14: "싱가포르 사람들이 좋아하는 관광지 TOP 10" answers from the nations' visit records.
      // Round 20: ten prepared Busan answers first, then the keyword rules.
      store.setCurrentRoute(answerFor(value));
      onNavigate('/itinerary/current');
    }, 650);
  }
  function selectPlace(place: Place) { setSelected(place); setRouteId(null); setCourseId(null); setNotice(''); setSuggestions(false); }
  function openCourse(id: string) { setCourseId(id); setSelected(null); setRouteId(null); setNotice(''); setSuggestions(false); }
  function closePreview() {
    setSelected(null); setRouteId(null); setCourseId(null); setNotice('');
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
  function checkIn() {
    if (!selected || !store.ready || !store.checkIn(selected.id)) return;
    const after = standingAt(withCheckin(getOccupation(selected), mine, 1), mine);
    // Round 16: a hidden landmark counts 1.5 places toward your nation's depth.
    const depth = isHiddenPlace(selected) ? ' 숨은 명소라 1.5곳으로 쳐요.' : '';
    setNotice((after.leading && after.margin <= 1 ? `${josa(mine.label, '이', '가')} 이곳을 차지했어요!` : `${mine.label}에 방문 1명을 더했어요.`) + depth);
  }
  function openRoute(item: PlaceRoute) {
    // Round 13: a featured course opens its course card.
    if (item.kind === 'featured') { openCourse(item.id); return; }
    if (item.href) { onNavigate(item.href); return; }
    // A generated link route becomes the current trip, like the AI course.
    store.setCurrentRoute(item.itinerary);
    onNavigate('/itinerary/current');
  }
  const added = Boolean(selected && store.currentRoute?.stops.some(stop => stop.placeId === selected.id));
  const full = (store.currentRoute?.stops.length || 0) >= 24;

  return <div className="home-screen">
    <HomeCatalogSearch query={query} onQueryChange={value => { setQuery(value); setSelected(null); setCourseId(null); setNotice(''); }} onNavigate={onNavigate} />
    <div className={`home-map-wrap${selected || course ? ' has-place-preview' : ''}`}>
      <BusanMap selected={selected?.id} onSelect={selectPlace} query={query} route={routePath} routeColor={shown?.color} onCourse={openCourse} />
      {course && courseRoute && <CourseCard course={course} mine={mine} ready={store.ready} onClose={closePreview} onPlace={selectPlace} onNavigate={onNavigate}
        onStart={() => { store.setCurrentRoute(courseRoute.itinerary); onNavigate('/itinerary/current'); }} />}
      {selected && <MapPlacePreview place={selected} added={added} full={full} ready={store.ready} notice={notice}
        mine={mine} checkedIn={store.checkins.includes(selected.id)} onCheckIn={checkIn}
        routes={routes} route={route} onRoute={item => item.id === route?.id ? openRoute(item) : setRouteId(item.id)}
        onClose={closePreview} onAdd={addPlace} onDetails={() => onNavigate(`/places/${selected.id}`)} onItinerary={() => onNavigate('/itinerary/current')}
        onShop={shopId => onNavigate(`/shop/near/${shopId}`)} />}
    </div>
    <div className="home-bottom">
      {/* Round 20: tapping the bar opens the keyboard and these suggestions together. */}
      {suggestions && !prompt.trim() && <div className="ai-suggestions glass" id="ai-suggestions"><span>이렇게 물어보세요</span><div className="ai-suggestion-chips">{AI_DEMO_QUESTIONS.map(value => <button key={value} type="button" onMouseDown={event => event.preventDefault()} onClick={() => { setPrompt(value); setSuggestions(false); ask(value); }}>{value}</button>)}</div></div>}
      <form className="ai-input glass" onSubmit={event => { event.preventDefault(); setSuggestions(false); ask(prompt); }}>
        <button type="button" className="orb-button" aria-label="AI 추천 질문 보기" aria-expanded={suggestions} onMouseDown={event => event.preventDefault()} onClick={() => { if (suggestions) { setSuggestions(false); inputRef.current?.blur(); } else { setSuggestions(true); inputRef.current?.focus(); } }}><span className="ai-orb" /></button>
        <input ref={inputRef} aria-label="AI에게 일정 요청" aria-controls="ai-suggestions" placeholder="광안리 3시간 코스 짜줘" enterKeyHint="send" value={prompt} onChange={event => setPrompt(event.target.value)} onFocus={() => setSuggestions(true)} onBlur={() => setSuggestions(false)} onKeyDown={event => { if (event.key === 'Escape') event.currentTarget.blur(); }} disabled={loading} />
        <button className="ai-send" aria-label="AI 코스 만들기" disabled={loading} onMouseDown={event => event.preventDefault()}><Icon name={loading ? 'clock' : 'travel'} size={18} /></button>
      </form>
    </div>
  </div>;
}

/** Round 11 place card: who holds it, what that unlocks, and routes through it. */
function MapPlacePreview({ place, added, full, ready, notice, mine, checkedIn, routes, route, onRoute, onCheckIn, onClose, onAdd, onDetails, onItinerary, onShop }: {
  place: Place; added: boolean; full: boolean; ready: boolean; notice: string; mine: MapNation; checkedIn: boolean;
  routes: PlaceRoute[]; route?: PlaceRoute; onRoute: (route: PlaceRoute) => void; onCheckIn: () => void;
  onClose: () => void; onAdd: () => void; onDetails: () => void; onItinerary: () => void; onShop: (shopId: string) => void;
}) {
  const preview = useRef<HTMLElement>(null);
  // Your own check-in counts for your nation (demo).
  const occupation = withCheckin(getOccupation(place), mine, checkedIn ? 1 : 0);
  const { nation, challenger } = occupation;
  const standing = standingAt(occupation, mine);
  const shop = findShopLandmark(place.id);
  useEffect(() => { preview.current?.focus({ preventScroll: true }); }, [place.id]);
  return <article ref={preview} className="map-place-preview glass" data-place-id={place.id} tabIndex={-1} aria-label={`${place.name} 미리보기`} onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); onClose(); } }}>
    <button className="map-preview-close icon-button" aria-label="장소 미리보기 닫기" onClick={onClose}><Icon name="close" size={16} /></button>
    <div className="map-preview-intro">
      <div className="map-preview-art"><img src={place.image} alt="" width={46} height={46} /></div>
      <div><span>{place.district} · {place.category}</span><h2>{place.name}</h2></div>
    </div>

    {/* Who holds it: the occupier, its share, and who is chasing. */}
    <section className={`mpp-hold${nation.code === mine.code ? ' is-mine' : ''}`} aria-label={`점령 국가 ${nation.label}, 방문 ${sharePercent(occupation.lead, occupation.total)}%. 2위 ${challenger.nation.label} ${occupation.gap}명 차이로 추격 중.`}>
      <div className="mpp-hold-head">
        <FlagIcon nation={nation} size={18} />
        <strong>{josa(nation.label, '이', '가')} 점령 중</strong>
        <span className="mpp-share">{sharePercent(occupation.lead, occupation.total)}%</span>
        <span className="mpp-chase"><Icon name="bolt" size={10} /><FlagIcon nation={challenger.nation} size={12} />{occupation.gap.toLocaleString('ko-KR')}명 차 추격</span>
      </div>
      <span className="mpp-bar" aria-hidden="true">{occupation.visitors.map(item => <i key={item.nation.code} className={item.nation.code === mine.code ? 'is-mine' : undefined} style={{ flexGrow: item.visitors, background: item.nation.code === mine.code ? '#e26aba' : nationFill(item.nation) }} />)}</span>
      {/* What holding it unlocks, and whether you have it. */}
      <button className="mpp-perk" disabled={!shop} onClick={() => shop && onShop(shop.id)} aria-label={`${nation.label} 여행자 ${occupation.discount}% 할인 NFT, 남은 ${occupation.remaining}장. ${standing.leading ? '지금 받을 수 있어요' : `내 나라 역전까지 ${standing.margin}명`}${shop ? '. 샵에서 보기' : ''}`}>
        <Icon name="ticket" size={12} />
        <span><b>{nation.label} 여행자 {occupation.discount}% 할인 NFT</b> · 남은 {occupation.remaining}장</span>
        <em className={standing.leading ? 'is-open' : undefined}>{standing.leading ? '지금 받을 수 있어요' : `역전까지 ${standing.margin.toLocaleString('ko-KR')}명`}</em>
        {shop && <Icon name="chevron-right" size={12} />}
      </button>
    </section>

    {/* Routes through this place: tap to draw one on the map, tap again to open it. */}
    {routes.length > 0 && <section className="mpp-routes" aria-label="이곳을 지나는 추천 루트">
      <h3>이곳을 지나는 추천 루트 <span>{routes.length}</span></h3>
      <div className="mpp-route-list">{routes.map(item => {
        const active = item.id === route?.id;
        const gain = routeGain(item, mine.code);
        return <button key={item.id} className={`mpp-route${active ? ' is-active' : ''}`} aria-pressed={active} onClick={() => onRoute(item)}
          aria-label={`${item.title}. ${item.stops.map(stop => stop.name).join(', ')}. ${gain ? `우리 땅이 될 수 있는 곳 ${gain}곳.` : ''} ${active ? (item.href || item.kind === 'featured' ? '눌러서 코스 보기' : '눌러서 일정으로 만들기') : '지도에 표시'}`}>
          {/* Round 12: a square photo so each route reads at a glance. */}
          <span className="mpp-route-thumb" aria-hidden="true"><img src={item.image} alt="" width={50} height={50} loading="lazy" />{item.letter && <b style={item.color ? { background: item.color } : undefined}>{item.letter}</b>}</span>
          <span className="mpp-route-body">
            <strong>{item.title}</strong>
            <span className="mpp-stops">{item.stops.map((stop, index) => <span key={`${stop.placeId}-${index}`}>{index > 0 && <i className="mpp-link" aria-hidden="true" />}<i className="mpp-dot" style={{ background: stop.nation.code === mine.code ? '#e26aba' : nationFill(stop.nation) }} aria-hidden="true" />{stop.name}</span>)}</span>
            <small>{item.meta}{gain > 0 && <b>우리 땅 +{gain}</b>}{active && <em>{item.href || item.kind === 'featured' ? '코스 보기' : '일정 만들기'}<Icon name="chevron-right" size={10} /></em>}</small>
          </span>
        </button>;
      })}</div>
    </section>}

    <div className="map-preview-actions">
      <button className={`btn mpp-checkin${checkedIn ? ' is-done' : ''}`} disabled={!ready || checkedIn} onClick={onCheckIn}><Icon name={checkedIn ? 'check' : 'pin'} size={14} />{checkedIn ? '방문 인증 완료' : <>여기 왔어요 <FlagIcon nation={mine} size={13} />+1</>}</button>
      <button className="btn btn-primary" disabled={!ready || added || full} onClick={onAdd}><Icon name={added ? 'check' : 'plus'} size={15} />{added ? '일정에 담김' : full ? '일정 24곳까지' : '일정에 추가'}</button>
      <button className="btn mpp-more" onClick={onDetails} aria-label={`${place.name} 자세히 보기`}><Icon name="arrow-right" size={15} /></button>
    </div>
    {added && <div className="map-preview-saved"><span role="status">{notice || '내 일정에 담긴 장소예요.'}</span><button onClick={onItinerary}>일정 보기 <Icon name="chevron-right" size={12} /></button></div>}
    {!added && notice && <p className="map-preview-notice" role="status">{notice}</p>}
  </article>;
}
