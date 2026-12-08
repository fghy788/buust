'use client';

import { useState } from 'react';
import { findProduct, formatSol, productsForRestaurant } from '@/lib/data';
import { merchantsNear } from '@/lib/shop-catalog';
import { findShopLandmark, hasShopCoordinates, hotelOffersForShopLandmark, restaurantsForShopLandmark, shopDistricts, shopLandmarks } from '@/lib/shop-landmarks';
import type { Product } from '@/lib/types';
import { matchesQuery, normalizeName } from '@/lib/catalog';
import { Icon } from './Icon';
import { restaurantImage } from '@/lib/catalog-offers';
import { formatVisitors, getOccupationById, nationPerks, totalVisitors } from '@/lib/occupation';
import { nationFill, nationForProfile, type MapNation } from '@/lib/map-nations';
import { dealsForNation, heldFirst, maxLandmarkDiscount, openDealsForNation, roundSol } from '@/lib/nation-offer';
import { useBuust } from '@/lib/store';
import { BusanTerritoryMap, TerritoryLegend } from './BusanTerritoryMap';
import { FlagIcon } from './MapOccupation';
import './landmark-shop.css';

/** Korean particle by final consonant: 일본이/호주가, 미국과/호주와. */
const josa = (word: string, withFinal: string, withoutFinal: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (code >= 0 && code <= 11171 && code % 28 ? withFinal : withoutFinal);
};

type Props = { onNavigate: (path: string) => void; landmarkId?: string };
const categories = ['식당', '카페', '호텔', '전체'] as const;
type Filter = typeof categories[number];

export function LandmarkShopScreen({ onNavigate, landmarkId }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('식당');
  const [district, setDistrict] = useState('전체');
  const START_CARDS = 6;
  const [visibleCount, setVisibleCount] = useState(START_CARDS);
  const [merchantCount, setMerchantCount] = useState(20);
  const selected = landmarkId ? findShopLandmark(landmarkId) : undefined;
  const search = query.trim().toLocaleLowerCase();
  const shown = shopLandmarks.filter(place => district === '전체' || place.district === district);
  const updateQuery = (value: string) => { setQuery(value); setVisibleCount(START_CARDS); setMerchantCount(20); };
  // Round 16: your nation comes from the profile (or ?nation=), known only after the store loads.
  const store = useBuust();
  const mine = store.ready ? nationForProfile(store.profile.nation) : null;

  if (!selected) {
    // Round 18: your nation's landmarks lead the list, and other nations' discounts are not shown.
    const ordered = heldFirst(shown, mine);
    const heldCount = mine ? shown.filter(place => getOccupationById(place.placeId)?.nation.code === mine.code).length : 0;
    return <div className="page-content ex-screen ls-screen">
      <button className="ls-benefit-strip glass" onClick={() => onNavigate('/shop/top100')} aria-label={`BUUST로 부산을 최대 ${maxLandmarkDiscount}% 싸게, 할인 혜택과 부산 맛집 TOP 100 둘러보기`}>
        <span className="ls-strip-ticket" aria-hidden="true"><Icon name="ticket" size={13}/><b>{maxLandmarkDiscount}<small>%</small></b></span>
        <span className="ls-strip-copy"><strong>부산을 <em>최대 {maxLandmarkDiscount}% 싸게</em> 즐겨보세요</strong><small>NFT 쿠폰으로 환전 없이 결제</small></span>
        <span className="ls-strip-arrow" aria-hidden="true"><Icon name="arrow-right" size={14}/></span>
      </button>
      <div className="ex-section-heading ls-start-heading"><h2>{district === '전체' ? '어디에서 시작할까요?' : `${district}에서 시작해요`}</h2><span role="status">{shown.length}곳</span></div>
      <div className="ls-list-tools"><label className="ls-region glass"><Icon name="pin" size={14}/><span>지역</span><select aria-label="관광지 지역 선택" value={district} onChange={event => { setDistrict(event.target.value); setVisibleCount(START_CARDS); }}><option value="전체">부산 전체</option>{shopDistricts.map(area => <option key={area} value={area}>{area}</option>)}</select></label></div>
      {mine && heldCount > 0 && <p className="ls-held-first"><FlagIcon nation={mine} size={14} /><span><b>우리 점령지</b>를 먼저 보여드려요 · 추가 할인 적용</span></p>}
      <div className="ls-landmarks">{ordered.slice(0, visibleCount).map(landmark => {
        const hasImage = landmark.illustrated || !landmark.image.includes('/placeholders/');
        const occupation = getOccupationById(landmark.placeId);
        const ours = !!(mine && occupation && occupation.nation.code === mine.code);
        return <button className={`ls-landmark glass ${ours ? 'is-ours' : ''}`} key={landmark.id} onClick={() => onNavigate(`/shop/near/${landmark.id}`)} aria-label={`${landmark.name} 주변 매장 보기${ours && occupation ? `, 우리 점령지, ${occupation.discount}% 추가 할인` : occupation ? `, 방문 1위 ${occupation.nation.label}` : ''}`}>
          <span className="ls-district">{landmark.district}</span>
          {occupation && (ours ? <span className="ls-occupation-chip is-ours" aria-hidden="true">{occupation.nation.flag}<b>점령지</b></span>
            : <span className="ls-occupation-chip is-flag" aria-hidden="true" title={`방문 1위 ${occupation.nation.label}`}>{occupation.nation.flag}</span>)}
          {hasImage ? <img className={landmark.illustrated ? '' : 'ls-photo'} src={landmark.image} alt="" loading="lazy" /> : <span className={`ls-attraction-art ls-art-${landmark.category}`} aria-hidden="true"><Icon name={landmark.category === '바다' || landmark.category === '자연' ? 'compass' : landmark.category === '야경' ? 'sparkles' : 'pin'} size={40}/><small>{landmark.category}</small></span>}
          <div><h3>{landmark.name}</h3>{ours && occupation && <span className="ls-occupation-benefit is-ours" aria-hidden="true">+{occupation.discount}% 추가 할인</span>}<p>{hasShopCoordinates(landmark) ? '가까운 식당·카페 보기' : `${landmark.district} 매장 보기`}</p></div><span className="ls-card-arrow"><Icon name="arrow-right" size={15} /></span>
        </button>;
      })}</div>
      {visibleCount < shown.length && <button className="btn glass ls-load-more" onClick={() => setVisibleCount(count => count + 24)}>관광지 {Math.min(24, shown.length - visibleCount)}곳 더 보기<Icon name="chevron-down" size={16}/></button>}
      {!shown.length && <div className="empty-state ex-empty"><Icon name="pin" size={28} /><h3>이 지역의 관광지를 준비하고 있어요</h3><button className="btn glass" onClick={() => setDistrict('전체')}>전체 관광지 보기</button></div>}
      {/* Round 19: pick a start first, then your held landmarks, the open deals and the district board. */}
      {mine && <NationDeals mine={mine} onNavigate={onNavigate} />}
      {mine && <OpenDeals mine={mine} onNavigate={onNavigate} />}
      <section className="ls-occupation-board glass" aria-label="구별 방문 1위 나라">
        <div className="ls-occupation-board-head"><h2>구마다 방문 1위 나라</h2><span>누적 방문 {formatVisitors(totalVisitors)}명 · 데모</span></div>
        <BusanTerritoryMap />
        <TerritoryLegend />
        <p>방문하고 이용권 NFT를 쓸 때마다 그 나라 방문자 수가 쌓여요. 랜드마크마다 방문자 1위 나라 여행자에게 한정 할인 NFT가 열려요.</p>
      </section>
      <p className="ex-footnote">식사권·할인권을 골라 Solana로 간편하게.<br />제휴와 이용권은 화면 체험을 위한 예시입니다.</p>
    </div>;
  }

  const located = hasShopCoordinates(selected);
  const occupation = getOccupationById(selected.placeId);
  const localNearby = located ? merchantsNear(selected) : [];
  const merchants = localNearby.filter(merchant => {
    const inCategory = filter === '전체' || (filter === '식당' && merchant.category === 'restaurant') || (filter === '카페' && merchant.category === 'cafe');
    return inCategory && `${merchant.name} ${merchant.menu} ${merchant.address}`.toLocaleLowerCase().includes(search);
  });
  const legacyNames = localNearby.map(merchant => normalizeName(merchant.name));
  const moreRestaurants = restaurantsForShopLandmark(selected).filter(restaurant =>
    !legacyNames.includes(normalizeName(restaurant.name)) && matchesQuery(restaurant, query) &&
    (filter === '전체' || filter === '식당' && restaurant.category === 'restaurant' || filter === '카페' && restaurant.category === 'cafe'));
  const hotels = hotelOffersForShopLandmark(selected).map(findProduct).filter((product): product is Product => !!product).filter(product => (filter === '전체' || filter === '호텔') && `${product.merchant} ${product.title}`.toLocaleLowerCase().includes(search));
  const close = merchants.filter(merchant => merchant.distance <= 3);
  const farther = merchants.filter(merchant => merchant.distance > 3);
  const hotelGroups = Object.values(hotels.reduce<Record<string, Product[]>>((groups, product) => { (groups[product.merchant] ||= []).push(product); return groups; }, {}));
  const count = merchants.length + hotelGroups.length + moreRestaurants.length;
  const openProduct = (id: string) => onNavigate(`/shop/near/${selected.id}/${id}`);
  // Your nation leads this landmark: its 1위 discount is already in the voucher prices below.
  const mineLeads = !!(mine && occupation && occupation.nation.code === mine.code);
  const myDiscount = mineLeads && occupation ? occupation.discount : 0;
  const merchantCards = (items: typeof merchants) => <div className="ls-merchant-list">{items.map(merchant => {
    const offers = merchant.productIds.map(findProduct).filter((product): product is Product => !!product);
    return <article className="ls-merchant glass" key={merchant.id}>
      <button className="ls-merchant-main" onClick={() => offers[0] && openProduct(offers[0].id)} aria-label={`${merchant.name} 이용권 보기`}>
        <img src={merchant.photo} alt={merchant.name} loading="lazy" />
        <div><span className="ls-merchant-meta">{merchant.category === 'restaurant' ? '식당' : '카페'} · 직선 약 {merchant.distance.toFixed(1)}km</span><h3>{merchant.name}<span className="ls-alley-badge">골목 가게</span></h3><p>{merchant.menu}</p><span className="ls-address"><Icon name="pin" size={12} />{merchant.address}</span></div>
      </button>
      <OfferRows offers={offers} onSelect={openProduct} discount={myDiscount} />
    </article>;
  })}</div>;

  return <div className="page-content ex-screen ls-screen">
    <section className="ls-selected glass"><div><p className="eyebrow">YOUR NEXT STOP</p><h1>{selected.name}</h1><p>{selected.area}</p><button className="pill" onClick={() => onNavigate('/shop')}>관광지 변경 <Icon name="chevron-right" size={13} /></button></div>{selected.illustrated || !selected.image.includes('/placeholders/') ? <img src={selected.image} alt="" /> : <span className="ls-selected-art" aria-hidden="true"><Icon name="pin" size={64}/></span>}</section>
    {occupation && <section className="ls-occupation glass" aria-label="이 랜드마크의 나라별 누적 방문">
      <div className="ls-occupation-top"><strong>나라별 누적 방문</strong><span>{occupation.total.toLocaleString('ko-KR')}명</span></div>
      <ol>{occupation.visitors.slice(0, 3).map((item, index) => <li key={item.nation.code}>
        <span className="rank">{index + 1}</span><span className="flag" aria-hidden="true">{item.nation.flag}</span><span className="name">{item.nation.label}</span>
        <span className="bar" aria-hidden="true"><i style={{ width: `${Math.max(6, Math.round(item.visitors / occupation.lead * 100))}%`, background: nationFill(item.nation) }} /></span>
        <span className="count">{item.visitors.toLocaleString('ko-KR')}명</span>
      </li>)}</ol>
      <p className="ls-occupation-reward"><span aria-hidden="true">{occupation.nation.flag}</span><span><b>{josa(occupation.nation.label, '이', '가')} 방문 1위라, {occupation.nation.label} 여행자에게 {occupation.discount}% 할인 NFT를 줘요.</b><small>{occupation.supply}장 중 남은 {occupation.remaining}장 · 2위 {josa(occupation.challenger.nation.label, '과', '와')} {occupation.gap.toLocaleString('ko-KR')}명 차이. 순위가 바뀌면 할인 대상도 바뀌어요.</small></span></p>
    </section>}
    {mineLeads && mine && occupation && <p className="ls-mine-note"><FlagIcon nation={mine} size={16} /><span><b>{mine.label} 여행자라서 이 근처 이용권은 {occupation.discount}% 더 싸요.</b><small>아래 가격에 이미 들어가 있어요 · 데모</small></span></p>}
    <p className="ls-place-description">{selected.description}</p>
    {!located && <p className="ls-distance-note"><Icon name="pin" size={15}/><span>이 관광지의 위치 정보가 아직 없어, {selected.district} 매장을 먼저 보여드려요. 방문 전 매장 주소를 확인해 주세요.</span></p>}
    <Search value={query} onChange={updateQuery} placeholder="매장 이름이나 메뉴를 검색하세요" label="주변 매장 검색" />
    <div className="ex-chips ls-category" aria-label="주변 매장 카테고리">{categories.map(category => <button key={category} className={`pill ${filter === category ? 'ex-chip-active' : ''}`} onClick={() => { setFilter(category); setMerchantCount(20); }} aria-pressed={filter === category}>{category}</button>)}</div>
    <div className="ex-section-heading ls-result-heading"><h2>{search ? '검색한 주변 매장' : filter === '전체' ? '주변에서 만나는 즐거움' : filter === '호텔' ? '이 권역에서 머물기' : `여행길에 들를 ${filter}`}</h2><span role="status">{count}곳</span></div>
    {!!close.length && merchantCards(close)}
    {!!farther.length && <section className="ls-farther"><div className="ls-subheading"><Icon name="compass" size={16} /><div><h3>조금 더 이동하면</h3><p>가까운 순으로 모았어요. 이동 거리를 확인해 주세요.</p></div></div>{merchantCards(farther)}</section>}
    {!!moreRestaurants.length && <section className="ls-more-restaurants"><div className="ex-section-heading"><h2>{located ? '공식 자료에서 찾은 주변 맛집' : `${selected.district}에서 찾은 맛집`}</h2><span>{moreRestaurants.length}곳</span></div><div className="ls-merchant-list">{moreRestaurants.slice(0, merchantCount).map(restaurant=>{
      const image=restaurantImage(restaurant);
      return <article className="ls-merchant glass" key={restaurant.id}><button className="ls-merchant-main" onClick={()=>onNavigate(`/shop/near/${selected.id}/food/${restaurant.id}`)} aria-label={`${restaurant.name} 매장과 이용권 보기`}><img src={image.src} alt={image.caption?'메뉴 일러스트':restaurant.name} loading="lazy"/><div><span className="ls-merchant-meta">{restaurant.distance == null ? `${restaurant.district} · 거리 정보 없음` : `직선 약 ${restaurant.distance.toFixed(1)}km`}{restaurant.rank?` · Buust ${restaurant.rank}위`:''}</span><h3>{restaurant.name}<span className="ls-alley-badge">골목 가게</span></h3><p>{restaurant.menu||restaurant.description}</p>{image.caption&&<small className="ls-address">메뉴 일러스트 · 매장 실사진 아님</small>}</div></button><OfferRows offers={productsForRestaurant(restaurant.id)} onSelect={openProduct} discount={myDiscount}/></article>;
    })}</div>{merchantCount < moreRestaurants.length && <button className="btn glass ls-load-more" onClick={() => setMerchantCount(count => count + 20)}>매장 {Math.min(20, moreRestaurants.length - merchantCount)}곳 더 보기<Icon name="chevron-down" size={16}/></button>}</section>}
    {!!hotelGroups.length && <div className="ls-merchant-list ls-hotels">{hotelGroups.map(offers => <article className="ls-merchant glass" key={offers[0].merchant}><button className="ls-merchant-main" onClick={() => openProduct(offers[0].id)} aria-label={`${offers[0].merchant} 이용권 보기`}><img src={offers[0].image} alt="" loading="lazy" /><div><span className="ls-merchant-meta">호텔 · {offers[0].district} 권역 추천</span><h3>{offers[0].merchant}</h3><p>산책의 끝에서, 여유로운 하룻밤.</p></div></button><OfferRows offers={offers} onSelect={openProduct} discount={myDiscount} /></article>)}</div>}
    {!count && <div className="empty-state ex-empty"><Icon name={filter === '호텔' ? 'hotel' : 'search'} size={28} /><h3>{query ? '일치하는 매장이 없어요' : '이곳의 혜택을 준비하고 있어요'}</h3><p>{query ? '다른 매장이나 메뉴로 찾아보세요.' : '다른 카테고리의 주변 매장을 둘러보세요.'}</p><button className="btn glass" onClick={() => { setQuery(''); setFilter('전체'); }}>이 랜드마크 주변 전체 보기</button></div>}
    <p className="ex-footnote">거리는 관광지에서 매장까지의 직선거리로,<br />실제 이동 경로와 다를 수 있어요.<br />공식 맛집 정보와 데모 이용권을 구분해 안내합니다.</p>
  </div>;
}

function Search({ value, onChange, placeholder, label }: { value: string; onChange: (value: string) => void; placeholder: string; label: string }) {
  return <label className="ex-search glass"><Icon name="search" size={18} /><input value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} aria-label={label} />{value && <button aria-label="검색어 지우기" onClick={() => onChange('')}><Icon name="close" size={15} /></button>}</label>;
}

/** discount: your nation's 1위 discount at this landmark (0 when another nation leads). */
function OfferRows({ offers, onSelect, discount = 0 }: { offers: Product[]; onSelect: (id: string) => void; discount?: number }) {
  return <div className="ls-offers">{offers.map(product => {
    const price = discount > 0 ? roundSol(product.price * (1 - discount / 100)) : product.price;
    return <button key={product.id} onClick={() => onSelect(product.id)} aria-label={`${product.merchant} ${product.title} ${formatSol(price)} SOL`}><span className={`ls-offer-kind ${product.kind === '할인권' ? 'is-discount' : ''}`}>{product.kind}</span><span className="ls-offer-title">{product.kind === '할인권' ? product.benefit : product.title}</span>{price < product.price && <span className="ls-offer-nation">−{discount}%</span>}<strong>{formatSol(price)} <small>SOL</small></strong><Icon name="chevron-right" size={14} /></button>;
  })}</div>;
}

/** Round 16: vouchers that are cheaper for you right now because your nation is 1위 at their landmark. */
function NationDeals({ mine, onNavigate }: { mine: MapNation; onNavigate: (path: string) => void }) {
  const deals = dealsForNation(mine);
  if (!deals.length) {
    const next = nationPerks(mine).next;
    return <section className="ls-nation-deals ls-nation-empty glass" aria-label={`${mine.label} 여행자 할인`}>
      <h2><FlagIcon nation={mine} size={18} />{mine.label} 여행자가 1위인 명소는 아직 없어요</h2>
      {next && <button className="pill" onClick={() => onNavigate(`/shop/near/${next.place.id}`)}>{next.place.name}에서 {next.standing.margin.toLocaleString('ko-KR')}명 더 오면 1위 · {next.occupation.discount}% 할인<Icon name="chevron-right" size={13} /></button>}
    </section>;
  }
  const top = Math.max(...deals.map(deal => deal.occupation.discount));
  // Round 18: "우리 점령지" matches the map toggle, so the app never says "Japan occupies Busan".
  return <section className="ls-nation-deals ls-ours" aria-label={`우리 점령지, ${mine.label}이 방문 1위인 곳의 추가 할인`}>
    <div className="ls-deals-head">
      <h2><FlagIcon nation={mine} size={18} />우리 점령지<span className="ls-deals-count">{deals.length}곳</span></h2>
      <span className="ls-deals-extra">추가 할인 <b>최대 +{top}%</b></span>
    </div>
    <p className="ls-deals-lead">{josa(mine.label, '이', '가')} 방문 1위인 곳이라, 기본 할인에 <b>{mine.label} 여행자 할인</b>이 더 붙어요.</p>
    <div className="ls-deals-row">{deals.map(({ landmark, occupation, product, price }) => <button key={landmark.id} className="ls-deal glass" onClick={() => onNavigate(`/shop/near/${landmark.id}/${product.id}`)} aria-label={`${landmark.name} 근처 ${product.merchant} ${product.title}, 추가 ${occupation.discount}% 할인 ${formatSol(price)} SOL`}>
      <span className="ls-deal-art">
        {/* eslint-disable-next-line @next/next/no-img-element -- same plain img as the shop cards, the photos are static assets */}
        <img src={product.image} alt="" loading="lazy" /><span className="ls-deal-off">+{occupation.discount}% 더</span>{landmark.illustrated && <img className="ls-deal-landmark" src={landmark.image} alt="" loading="lazy" />}</span>
      <span className="ls-deal-body"><small><Icon name="pin" size={11} />{landmark.name}</small><b>{product.merchant}</b><span className="ls-deal-title">{product.title}</span><span className="ls-deal-price"><strong>{formatSol(price)} <small>SOL</small></strong><del>{formatSol(product.price)}</del></span></span>
    </button>)}</div>
  </section>;
}

/** Round 18: landmarks another nation leads, where the shop's own voucher discount is still yours. */
function OpenDeals({ mine, onNavigate }: { mine: MapNation; onNavigate: (path: string) => void }) {
  const deals = openDealsForNation(mine);
  if (!deals.length) return null;
  return <section className="ls-nation-deals ls-open" aria-label="1위는 아니어도 할인되는 관광지">
    <div className="ls-deals-head"><h2>1위는 아니어도 할인돼요<span className="ls-deals-count">{deals.length}곳</span></h2></div>
    <p className="ls-deals-lead">비록 1위는 아니지만, 이런 관광지에도 할인 혜택이 있어요.</p>
    <div className="ls-deals-row">{deals.map(({ landmark, occupation, product, base, rank, behind }) => <button key={landmark.id} className="ls-deal glass" onClick={() => onNavigate(`/shop/near/${landmark.id}/${product.id}`)} aria-label={`${landmark.name} 근처 ${product.merchant} ${product.title}, 기본 ${base}% 할인 ${formatSol(product.price)} SOL`}>
      <span className="ls-deal-art">
        {/* eslint-disable-next-line @next/next/no-img-element -- same plain img as the shop cards, the photos are static assets */}
        <img src={product.image} alt="" loading="lazy" /><span className="ls-deal-off is-base">−{base}%</span>{landmark.illustrated && <img className="ls-deal-landmark" src={landmark.image} alt="" loading="lazy" />}</span>
      <span className="ls-deal-body"><small><Icon name="pin" size={11} />{landmark.name}</small><b>{product.merchant}</b><span className="ls-deal-title">{product.title}</span><span className="ls-deal-price"><strong>{formatSol(product.price)} <small>SOL</small></strong>{product.originalPrice > product.price && <del>{formatSol(product.originalPrice)}</del>}</span>
        <span className="ls-deal-chase"><FlagIcon nation={mine} size={11} />{rank}위 · {behind.toLocaleString('ko-KR')}명 더 오면 +{occupation.discount}%</span></span>
    </button>)}</div>
  </section>;
}
