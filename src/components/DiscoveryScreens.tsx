'use client';

import { useState } from 'react';
import { attractions, catalogMetadata, findAttraction, findRestaurant, foodThemes, matchesQuery, restaurants, restaurantsNear, topRestaurants, type CatalogRecord, type Restaurant } from '@/lib/catalog';
import { courses, productsForRestaurant, formatSol, places } from '@/lib/data';
import { useBuust } from '@/lib/store';
import { Icon } from './Icon';
import { RouteMap } from './BusanMap';
import { MerchantOfferCard } from './MerchantOfferCard';
import { restaurantImage } from '@/lib/catalog-offers';
import type { Product } from '@/lib/types';
import './voucher-flow.css';
import './discovery.css';

type Nav = { onNavigate: (path: string) => void };
const districts = ['전체 지역', '중구', '서구', '동구', '영도구', '부산진구', '동래구', '남구', '북구', '해운대구', '사하구', '금정구', '강서구', '연제구', '수영구', '사상구', '기장군'];
const foodFilters = ['전체 음식', '밀면', '돼지국밥', '해산물', '고기', '분식', '카페'];
const foodMatches = (item: Restaurant, filter: string) => filter === '전체 음식' || (filter === '카페' ? item.category === 'cafe' : `${item.menu} ${item.tags.join(' ')} ${item.description}`.replaceAll('메밀면', '소바').includes(filter));

function RecordArt({ record, large = false }: { record: CatalogRecord; large?: boolean }) {
  const foodImage = 'menu' in record ? restaurantImage(record as Restaurant) : null;
  const src = foodImage?.src || record.photo;
  return <div className={`catalog-art ${large ? 'is-large' : ''}`}>
    {src && !src.includes('/placeholders/') ? <img src={src} alt={foodImage?.caption ? `${record.name} 메뉴 일러스트` : record.name} loading="lazy" /> : <><Icon name="pin" size={large ? 58 : 26} />{large && <span>DISCOVER BUSAN</span>}</>}
    {foodImage?.caption&&<span className="catalog-art-label">{large?foodImage.caption:'일러스트'}</span>}
  </div>;
}
function OfferHint({id}:{id:string}){
 const offers=productsForRestaurant(id);
 return <small className="catalog-offer-hint">{offers.map(product=>`${product.kind} ${formatSol(product.price)} SOL`).join(' · ')} · 데모</small>;
}
function Search({ value, change, placeholder }: { value: string; change: (text: string) => void; placeholder: string }) {
  return <label className="ex-search glass"><Icon name="search" size={17} /><input aria-label={placeholder} placeholder={placeholder} value={value} onChange={event => change(event.target.value)} />{value && <button aria-label="검색어 지우기" onClick={() => change('')}><Icon name="close" size={15} /></button>}</label>;
}
export function Sources({ record }: { record: CatalogRecord }) {
  const food = 'editorialSources' in record ? record as Restaurant : undefined;
  return <details className="catalog-sources glass"><summary>자료와 출처 <Icon name="chevron-down" size={16} /></summary><p>자료 확인일 {record.checkedAt} · 방문 전 최신 운영 정보를 확인해 주세요.</p><a href={record.sourceUrl} target="_blank" rel="noopener noreferrer">{record.sourceName}<Icon name="arrow-right" size={14} /></a>{food?.editorialSources.map((source, index) => <a key={source.url + index} href={source.url} target="_blank" rel="noopener noreferrer"><span>{source.name}{source.claim && <small>{source.claim}</small>}</span><Icon name="arrow-right" size={14} /></a>)}{record.photoCredit && <p>사진: {record.photoCredit}</p>}</details>;
}

export function FoodRankingScreen({ onNavigate, initialQuery = '' }: Nav & { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery), [district, setDistrict] = useState('전체 지역'), [filter, setFilter] = useState('전체 음식'), [mode, setMode] = useState<'top' | 'all'>('top'), [limit, setLimit] = useState(20);
  const list = (mode === 'top' ? topRestaurants : restaurants).filter(item => (district === '전체 지역' || item.district === district) && foodMatches(item, filter) && matchesQuery(item, query));
  const resetLimit = () => setLimit(20);
  return <div className="page-content ex-screen catalog-screen">
    <div className="catalog-stats glass"><span><strong>{restaurants.length}</strong> 맛집·카페</span><span><strong>{attractions.length}</strong> 관광 자료</span><span><strong>{foodThemes.length}</strong> 미식 코스</span></div>
    <Search value={query} change={value => { setQuery(value); resetLimit(); }} placeholder="맛집 이름, 메뉴, 동네 검색" />
    <div className="catalog-controls"><div className="catalog-tabs"><button className={mode === 'top' ? 'active' : ''} aria-pressed={mode === 'top'} onClick={() => { setMode('top'); resetLimit(); }}>TOP {topRestaurants.length}</button><button className={mode === 'all' ? 'active' : ''} aria-pressed={mode === 'all'} onClick={() => { setMode('all'); resetLimit(); }}>전체 {restaurants.length}</button></div><select aria-label="맛집 지역 선택" value={district} onChange={event => { setDistrict(event.target.value); resetLimit(); }}>{districts.map(value => <option key={value}>{value}</option>)}</select></div>
    <div className="ex-chips catalog-chips">{foodFilters.map(value => <button key={value} className={`pill ${filter === value ? 'ex-chip-active' : ''}`} aria-pressed={filter === value} onClick={() => { setFilter(value); if (value === '카페') setMode('all'); resetLimit(); }}>{value}</button>)}</div>
    <details className="catalog-method glass"><summary>추천 순위는 어떻게 정했나요?<Icon name="info" size={15} /></summary><p>공식 자료 수록, 확인한 추가 출처, 부산 대표 음식, 정보의 충실도를 조합한 Buust의 탐색용 선정 순위입니다. 공식 미식 순위나 실제 평점은 아닙니다.</p><ul><li>공식 관광 자료 수록 40점</li><li>추가 확인 출처: 도메인당 10점, 최대 30점</li><li>부산 대표 음식 15점</li><li>공식 수상·선정 근거: 건당 10점, 최대 20점</li><li>주소·좌표 확보 5점</li></ul><p>동점은 이름순으로 정렬합니다. 자료 확인일 {catalogMetadata.checkedAt}. 검색·필터를 적용해도 전체 추천 순위 번호를 유지합니다.</p></details>
    <div className="ex-section-heading"><h2>{query ? '검색한 부산의 맛' : '어떤 맛부터 만날까요?'}</h2><span role="status">{list.length}곳</span></div>
    <div className="catalog-list">{list.slice(0, limit).map(item => <button key={item.id} className="catalog-row glass" onClick={() => onNavigate(`/shop/food/${item.id}`)} aria-label={`${item.rank ? `${item.rank}위 ` : ''}${item.name} 맛집 정보`}><RecordArt record={item} /><div><span className="catalog-row-meta">{item.rank ? `Buust 추천 ${item.rank}위 · ` : ''}{item.district}</span><h3>{item.name}</h3><p>{item.menu || item.description}</p><small>{item.rankingReason}</small><OfferHint id={item.id}/></div><Icon name="chevron-right" size={17} /></button>)}</div>
    {!list.length && <p className="empty-state">조건에 맞는 매장이 없어요. 다른 지역이나 메뉴를 골라보세요.</p>}
    {list.length > limit && <button className="btn glass catalog-more" onClick={() => setLimit(value => value + 20)}>20곳 더 보기 <span>{Math.min(limit, list.length)} / {list.length}</span></button>}
    <button className="catalog-banner glass" onClick={() => onNavigate('/courses/food')}><Icon name="food" size={24} /><span><strong>밀면 한 그릇에서 시작하는 여행</strong><small>맛집과 산책을 잇는 {foodThemes.length}개 코스</small></span><Icon name="chevron-right" size={18} /></button>
  </div>;
}

export function RestaurantDetail({ id, onNavigate }: Nav & { id: string }) {
  const record = findRestaurant(id), store = useBuust();
  if (!record) return <Missing onNavigate={onNavigate} />;
  const place = places.find(place => place.dataKind === 'restaurant' && place.catalogId === record.id);
  const offers = productsForRestaurant(record.id);
  function add(product?:Product) {
    if (!record || !place) return;
    const stop = { id: `stop-${record.id}`, placeId: place.id, name: record.name, minutes: 45, note: record.menu || record.description, productIds: product?[product.id]:[] };
    const current = store.currentRoute;
    store.setCurrentRoute(current ? { ...current, stops: current.stops.some(item => item.placeId === place.id) ? current.stops.map(item=>item.placeId===place.id&&product?{...item,productIds:[...new Set([...item.productIds,product.id])]}:item) : [...current.stops, stop] } : { id: `food-day-${record.id}`, title: `${record.district} 맛집 산책`, subtitle: '내가 고른 부산의 맛', author: 'Buust', avatar: 'B', nation: '🇰🇷', duration: '자유 일정', review: '방문 전 운영 정보를 확인하고 이동 시간을 여유 있게 잡아주세요.', source: 'saved', tags: ['맛집', record.district], image: place.photo, stops: [stop] });
    onNavigate('/itinerary/current');
  }
  return <div className="page-content catalog-detail"><span className="eyebrow">BUSAN FOOD GUIDE</span><h1>{record.name}</h1><p className="catalog-location"><Icon name="pin" size={15} />{record.district} · {record.category === 'cafe' ? '카페' : '식당'}</p>
    <MerchantOfferCard offers={offers} onAdd={add} onBuy={product=>{store.setCheckoutItems([{productId:product.id}]);onNavigate('/checkout');}} addedIds={store.currentRoute?.stops.find(item=>item.placeId===place?.id)?.productIds}/>
    {record.rank && <section className="catalog-rank glass"><strong>Buust 추천 <b>{record.rank}</b>위</strong><p>{record.rankingReason}</p><small>공식 자료와 추가 출처를 바탕으로 한 자체 선정 순위</small></section>}
    <p className="catalog-description">{record.description}</p><div className="catalog-facts glass"><div><span>대표 메뉴</span><p>{record.menu || '원문에서 메뉴를 확인해 주세요.'}</p></div><div><span>주소</span><p>{record.address || '자세한 위치는 원문을 확인해 주세요.'}</p></div></div>
    <div className="catalog-tags">{record.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
    <Sources record={record} />
    <div className="catalog-detail-actions"><a className="btn glass" href={`https://map.naver.com/p/search/${encodeURIComponent(`${record.name} ${record.address}`)}`} target="_blank" rel="noopener noreferrer"><Icon name="map" size={17} />지도에서 찾기</a><button className="btn btn-primary" onClick={()=>add()}><Icon name="plus" size={17} />일정에 추가</button></div>

  </div>;
}

export function AttractionCatalogScreen({ onNavigate, initialQuery = '' }: Nav & { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery), [district, setDistrict] = useState('전체 지역'), [limit, setLimit] = useState(24);
  const list = attractions.filter(record => (district === '전체 지역' || record.district === district) && matchesQuery(record, query));
  return <div className="page-content ex-screen catalog-screen"><div className="ex-page-heading"><p className="eyebrow">MORE PLACES, MORE BUSAN</p><h1>부산의 새로운 장면,<br />{attractions.length}개의 여행 힌트.</h1><p className="ex-intro">공식 관광 자료로 만나는 해변·공원·시장·문화 공간.</p></div><Search value={query} change={value => { setQuery(value); setLimit(24); }} placeholder="관광지, 테마, 지역 검색" /><div className="catalog-controls"><span className="muted" role="status">{list.length}개 자료</span><select aria-label="관광지 지역 선택" value={district} onChange={event => { setDistrict(event.target.value); setLimit(24); }}>{districts.map(item => <option key={item}>{item}</option>)}</select></div><div className="catalog-list">{list.slice(0, limit).map(record => <button className="catalog-row glass" key={record.id} onClick={() => onNavigate(`/discover/${record.id}`)} aria-label={`${record.name} 관광 정보`}><RecordArt record={record} /><div><span className="catalog-row-meta">{record.district} · {record.category}{record.listingKind === 'article' ? ' · 여행 기사' : ''}</span><h3>{record.name}</h3><p>{record.description}</p></div><Icon name="chevron-right" size={16} /></button>)}</div>{!list.length && <p className="empty-state">다른 관광지 이름이나 지역으로 검색해 주세요.</p>}{list.length > limit && <button className="btn glass catalog-more" onClick={() => setLimit(value => value + 24)}>24곳 더 보기 <span>{limit} / {list.length}</span></button>}<p className="ex-footnote">비짓부산 공식 관광 자료 · {catalogMetadata.checkedAt} 확인<br />명소와 여러 장소를 소개한 여행 기사를 구분합니다.</p></div>;
}

export function AttractionDetail({ id, onNavigate }: Nav & { id: string }) {
  const record = findAttraction(id), store = useBuust();
  if (!record) return <Missing onNavigate={onNavigate} />;
  const nearby = record.latitude != null && record.longitude != null ? restaurantsNear(record.latitude, record.longitude, 4) : [];
  const place = places.find(place => place.id === record.id || place.catalogId === record.id) || places.find(place => place.name === record.name);
  function add() {
    if (!record || !place) return;
    const stop = { id: `stop-${record.id}`, placeId: place.id, name: record.name, minutes: 45, note: record.description, productIds: [] };
    const current = store.currentRoute;
    store.setCurrentRoute(current ? { ...current, stops: current.stops.some(item => item.placeId === place.id) ? current.stops : [...current.stops, stop] } : { id: `public-day-${record.id}`, title: `${record.district} 여행`, subtitle: '내가 고른 부산의 장소', author: 'Buust', avatar: 'B', nation: '🇰🇷', duration: '자유 일정', review: '공식 관광 자료를 바탕으로 직접 만드는 여행입니다.', source: 'saved', tags: record.tags, image: place.photo, stops: [stop] });
    onNavigate('/itinerary/current');
  }
  return <div className="page-content catalog-detail"><RecordArt record={record} large /><span className="eyebrow">OFFICIAL BUSAN TRAVEL GUIDE</span><h1>{record.name}</h1><p className="catalog-location">{record.district} · {record.category}{record.listingKind === 'article' ? ' · 여행 기사' : ''}</p><p className="catalog-description">{record.description}</p><div className="catalog-tags">{record.tags.map(tag => <span key={tag}>{tag}</span>)}</div>{record.address && <div className="catalog-facts glass"><div><span>주소</span><p>{record.address}</p></div></div>}<Sources record={record} /><div className="catalog-detail-actions"><a className="btn glass" href={`https://map.naver.com/p/search/${encodeURIComponent(`${record.name} ${record.address}`)}`} target="_blank" rel="noopener noreferrer"><Icon name="map" size={17} />지도에서 찾기</a>{place && <button className="btn btn-primary" onClick={()=>add()}><Icon name="plus" size={17} />일정에 추가</button>}</div>{!!nearby.length && <section><div className="ex-section-heading"><h2>이곳 주변의 부산 맛집</h2></div><div className="catalog-list">{nearby.map(item => <button className="catalog-row glass" key={item.id} onClick={() => onNavigate(`/shop/food/${item.id}`)}><RecordArt record={item} /><div><span className="catalog-row-meta">직선 약 {item.distance.toFixed(1)}km{item.rank ? ` · Buust ${item.rank}위` : ''}</span><h3>{item.name}</h3><p>{item.menu}</p></div><Icon name="chevron-right" size={16} /></button>)}</div></section>}</div>;
}

export function FoodCoursesScreen({ onNavigate }: Nav) {
  const routes = courses.filter(route => foodThemes.some(theme => theme.id === route.id));
  return <div className="page-content ex-screen catalog-screen"><div className="ex-page-heading"><p className="eyebrow">TASTE YOUR WAY AROUND</p><h1>한 그릇의 부산에서<br />오늘의 여행까지.</h1><p className="ex-intro">밀면·국밥·시장 간식과 산책을 잇는 코스.<br />식사량과 이동 시간을 생각해 골라보세요.</p></div><div className="food-theme-list">{routes.map(route => <button className="food-theme-card glass" key={route.id} onClick={() => onNavigate(`/courses/${route.id}`)}><RouteMap route={route} compact /><div><span className="catalog-row-meta">{route.tags[0]} · {route.duration}</span><h2>{route.title}</h2><p>{route.subtitle}</p><small>{route.stops.map(stop => stop.name).join(' → ')}</small></div></button>)}</div><p className="ex-footnote">자료에 소개된 장소를 Buust가 연결한 추천 동선입니다.<br />영업시간·대기시간·교통 상황에 따라 조정해 주세요.</p></div>;
}

export function HomeCatalogSearch({ query, onQueryChange, onNavigate }: Nav & { query: string; onQueryChange: (text: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const results = query.trim() ? attractions.filter(record => matchesQuery(record, query)).slice(0, 5) : [];
  const foodResults = query.trim() ? restaurants.filter(record => matchesQuery(record, query)).slice(0, 3) : [];
  return <div className="home-catalog-search"><div className="map-search glass"><Icon name="search" size={18} /><input aria-label="부산 관광지 검색" placeholder="마음이 향하는 곳을 찾아보세요" value={query} onFocus={() => setExpanded(true)} onKeyDown={event => { if (event.key === 'Escape') setExpanded(false); if (event.key === 'Enter') onNavigate(`/discover?q=${encodeURIComponent(query)}`); }} onChange={event => { onQueryChange(event.target.value); setExpanded(true); }} />{query && <button className="icon-button" aria-label="검색어 지우기" onClick={() => onQueryChange('')}><Icon name="close" size={15} /></button>}</div>{expanded && <section className="home-search-results glass" aria-label="부산 장소 검색 결과"><div className="section-title"><h3>{query ? '찾아본 부산' : '더 많은 부산을 만나보세요'}</h3><button className="icon-button" aria-label="장소 검색 닫기" onClick={() => setExpanded(false)}><Icon name="close" size={16} /></button></div>{results.map(record => <button className="home-search-row" key={record.id} onClick={() => onNavigate(`/discover/${record.id}`)}><Icon name="pin" size={15} /><span><b>{record.name}</b><small>{record.district} · {record.category}</small></span><Icon name="chevron-right" size={13} /></button>)}{foodResults.map(record => <button className="home-search-row" key={record.id} onClick={() => onNavigate(`/shop/food/${record.id}`)}><Icon name="food" size={15} /><span><b>{record.name}</b><small>{record.district} · {record.menu}</small></span><Icon name="chevron-right" size={13} /></button>)}{query && !results.length && !foodResults.length && <p className="muted">일치하는 장소가 없어요.</p>}<div className="home-search-links"><button onClick={() => onNavigate(`/discover?q=${encodeURIComponent(query)}`)}>관광 자료 {attractions.length}개 보기 <Icon name="arrow-right" size={14} /></button><button onClick={() => onNavigate('/shop/top100')}>맛집 TOP {topRestaurants.length} <Icon name="arrow-right" size={14} /></button></div></section>}</div>;
}
function Missing({ onNavigate }: Nav) { return <div className="empty-state"><h2>자료를 찾을 수 없어요.</h2><button className="btn glass" onClick={() => onNavigate('/shop/top100')}>부산 맛집 둘러보기</button></div>; }
