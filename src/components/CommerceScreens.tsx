'use client';

import { useRef, useState } from 'react';
import { aiRoute, discountPercent, findProduct, formatSol } from '@/lib/data';
import { useBuust } from '@/lib/store';
import type { CheckoutItem, Product } from '@/lib/types';
import { Icon } from './Icon';
import './commerce.css';
import './voucher-flow.css';

type Navigate = { onNavigate: (path: string) => void };

function futureDate() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function ProductThumb({ product, className = '' }: { product: Product; className?: string }) {
  return <img className={`commerce-thumb ${product.category === 'hotel' ? 'is-hotel' : ''} ${className}`} src={product.image} alt={product.merchant} />;
}

function Missing({ onNavigate, label }: Navigate & { label: string }) {
  return <div className="page-content empty-state"><Icon name="ticket" size={36} /><h2>{label}</h2><p className="muted">샵에서 새로운 부산의 즐거움을 찾아보세요.</p><button className="btn btn-primary" onClick={() => onNavigate('/shop')}>샵 둘러보기</button></div>;
}

export function ProductDetail({ id, onNavigate }: Navigate & { id: string }) {
  const store = useBuust();
  const product = findProduct(id);
  const [date, setDate] = useState(futureDate);
  const [guests, setGuests] = useState(2);
  const [stopIndex, setStopIndex] = useState(0);
  const [showRoutePicker, setShowRoutePicker] = useState(false);
  const [error, setError] = useState('');
  if (!product) return <Missing onNavigate={onNavigate} label="상품을 찾을 수 없어요" />;
  const route = store.currentRoute || aiRoute;
  const saving = Math.max(0, Math.round((1 - product.price / product.originalPrice) * 100));
  const isHotel = product.category === 'hotel';
  const isStay = product.kind === '숙박권';

  function buy() {
    if (!product) return;
    if (isStay && (!date || date < futureDate())) { setError('체크인 날짜는 내일 이후로 선택해 주세요.'); return; }
    const item: CheckoutItem = { productId: product.id };
    if (isStay) item.booking = { date, guests };
    store.setCheckoutItems([item]);
    onNavigate('/checkout');
  }

  function addToRoute() {
    if (!product || !route.stops.length) return;
    const safeIndex = Math.min(stopIndex, route.stops.length - 1);
    const next = { ...route, stops: route.stops.map((stop, index) => index === safeIndex ? { ...stop, productIds: [...new Set([...stop.productIds, product.id])] } : { ...stop, productIds: [...stop.productIds] }) };
    store.setCurrentRoute(next);
    onNavigate('/itinerary/current');
  }

  return <div className="commerce-page page-content">
    <div className={`commerce-product-hero glass ${isHotel ? 'hotel-hero' : ''}`}>
      <ProductThumb product={product} />
      <span className="commerce-hero-pill"><Icon name={isHotel ? 'hotel' : product.category === 'cafe' ? 'coffee' : 'food'} size={14} />{product.kind}</span>
      <span className="commerce-hero-location"><Icon name="pin" size={13} />{product.district}</span>
    </div>

    {product.imageCaption&&<p className="commerce-image-caption">{product.imageCaption}</p>}
    <div className="commerce-product-heading">
      <div className="commerce-inline"><span className="eyebrow">A LITTLE MORE BUSAN</span>{product.rating>0?<span className="commerce-rating"><Icon name="star" size={14} />{product.rating.toFixed(1)}</span>:<span className="commerce-demo-badge">데모 이용권</span>}</div>
      <p className="commerce-merchant">{product.merchant}</p>
      <h1>{product.title}</h1>
      <p className="muted commerce-description">{product.description}</p>
      <div className="commerce-price-row"><span className="commerce-discount">{product.kind==='할인권'?'할인권 가격':saving > 0 ? `${saving}%` : 'DEMO'}</span><strong>{formatSol(product.price)} <small>SOL</small></strong>{product.originalPrice > product.price && <del>{formatSol(product.originalPrice)} SOL</del>}</div>
    </div>

    <div className="commerce-benefit glass"><span className="commerce-benefit-icon"><Icon name="ticket" size={21} /></span><div><b>Buust에서 준비하는 작은 혜택</b><p>{product.benefit}</p></div></div>

    {isStay && <section className="commerce-section glass">
      <h2><Icon name="courses" size={18} />머무를 날을 골라주세요</h2>
      <label className="commerce-field"><span>체크인 · 1박</span><input aria-label="체크인 날짜" type="date" min={futureDate()} value={date} onChange={event => { setDate(event.target.value); setError(''); }} /></label>
      <div className="commerce-field"><span>투숙 인원</span><div className="commerce-stepper"><button aria-label="인원 줄이기" onClick={() => setGuests(value => Math.max(1, value - 1))} disabled={guests === 1}><Icon name="minus" size={16} /></button><b>{guests}명</b><button aria-label="인원 늘리기" onClick={() => setGuests(value => Math.min(4, value + 1))} disabled={guests === 4}><Icon name="plus" size={16} /></button></div></div>
      <p className="commerce-caption">날짜와 인원 선택을 체험하는 데모 상품입니다.</p>
    </section>}

    <section className="commerce-section glass">
      <h2>사용 전에 확인해 주세요</h2>
      <ul className="commerce-terms"><li>{product.kind === '할인권' ? '매장 결제 시 할인 혜택을 적용하는 샘플 이용권입니다.' : isHotel ? '선택한 날짜 기준 1박 이용권입니다.' : '표시된 상품 1개와 교환하는 샘플 이용권입니다.'}</li><li>구매한 이용권은 마이 페이지에서 확인할 수 있어요.</li><li>이 데모에서는 실제 예약이나 결제가 이루어지지 않아요.</li></ul>
    </section>

    {product.rating>0&&<section className="commerce-review-section">
      <div className="commerce-inline"><h2>여행자의 한마디</h2><span className="commerce-caption">샘플 리뷰</span></div>
      <div className="commerce-review glass"><span className="commerce-avatar"><img src="/assets/avatars/yuna.svg" alt="" /></span><div><div className="commerce-inline"><b>유나</b><span className="commerce-stars">★★★★★</span></div><small className="muted">{store.profile.nation} 여행자</small><p>{isHotel ? '바다를 보며 천천히 쉬어 가기 좋았어요. 다음 부산 여행에도 하루는 여유롭게 머물고 싶어요.' : product.category === 'cafe' ? '산책 중간에 쉬어 가기 좋은 곳이에요. 여행 루트에 넣어두니 찾아가기 편했어요.' : '부산에 오면 먹고 싶었던 한 끼! 산책 후 들르니 더 맛있었어요.'}</p></div></div>
    </section>}

    {showRoutePicker && <section className="commerce-section glass commerce-route-picker"><div className="commerce-inline"><h2>어느 일정에 추가할까요?</h2><button className="icon-button" aria-label="일정 선택 닫기" onClick={() => setShowRoutePicker(false)}><Icon name="close" size={17} /></button></div><p className="commerce-caption">{route.title}</p><label className="commerce-field"><span>방문지</span><select aria-label="추가할 방문지" value={stopIndex} onChange={event => setStopIndex(Number(event.target.value))}>{route.stops.map((stop, index) => <option key={stop.id} value={index}>{stop.name}</option>)}</select></label><button className="btn btn-primary commerce-full" onClick={addToRoute}>이 방문지에 추가</button></section>}
    {error && <p role="alert" className="commerce-error">{error}</p>}
    <div className="commerce-actions"><button className="btn commerce-secondary" onClick={() => setShowRoutePicker(value => !value)}><Icon name="plus" size={17} />일정에 담기</button><button className="btn btn-primary" onClick={buy}>이용권 구매</button></div>
    <p className="commerce-demo-line"><span className="solana-mini"><i /><i /><i /></span>Solana · 데모 상품</p>
  </div>;
}

export function CheckoutScreen({ onNavigate }: Navigate) {
  const store = useBuust();
  const lock = useRef(false);
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState('');
  const [issued, setIssued] = useState<string[] | null>(null);
  const items = store.checkoutItems.flatMap((item, index) => { const product = findProduct(item.productId); return product ? [{ item, product, index }] : []; });
  const total = items.reduce((sum, { product }) => sum + product.price, 0);
  const savings = items.reduce((sum, { product }) => sum + Math.max(0, product.originalPrice - product.price), 0);

  function setBooking(index: number, date: string, guests: number) {
    store.setCheckoutItems(store.checkoutItems.map((item, itemIndex) => itemIndex === index ? { ...item, booking: { date, guests } } : item), store.checkoutRouteId || undefined);
    setError('');
  }

  async function pay() {
    if (lock.current || !items.length) return;
    lock.current = true; setBuying(true); setError('');
    try {
      await new Promise(resolve => setTimeout(resolve, 450));
      const result = store.purchase();
      if (result.ok) setIssued(result.ticketIds || []);
      else setError(result.error || '결제를 완료하지 못했어요. 다시 확인해 주세요.');
    } catch { setError('결제 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.'); }
    finally { lock.current = false; setBuying(false); }
  }

  if (issued) return <div className="page-content commerce-page commerce-success">
    <div className="commerce-success-orb"><Icon name="check" size={35} strokeWidth={2} /></div><span className="eyebrow">READY TO GO</span><h1>부산을 즐길 준비 완료!</h1><p className="muted">데모 이용권 {issued.length}장이 발급되었어요.<br />이제 나만의 부산을 만나러 가볼까요?</p>
    <div className="commerce-issued-list">{issued.map(id => { const ticket = store.tickets.find(value => value.id === id); const product = ticket && findProduct(ticket.productId); return product && <button key={id} className="commerce-issued glass" onClick={() => onNavigate(`/my/tickets/${id}`)}><ProductThumb product={product} /><span><small>{product.merchant}</small><b>{product.title}</b><em>이용권 보기</em></span><Icon name="chevron-right" size={19} /></button>; })}</div>
    <button className="btn btn-primary commerce-full" onClick={() => onNavigate('/my')}>내 이용권으로</button><button className="btn commerce-full" onClick={() => onNavigate('/')}>다른 장소 둘러보기</button><p className="commerce-demo-line">실제 자산 이동 없이 완료된 데모 결제입니다.</p>
  </div>;

  if (!store.ready) return <div className="page-content empty-state"><p>이용권을 불러오고 있어요.</p></div>;
  if (!items.length) return <Missing onNavigate={onNavigate} label="아직 담은 이용권이 없어요" />;

  return <div className="page-content commerce-page">
    <div className="commerce-checkout-heading"><span className="eyebrow">ONE TAP, MORE BUSAN</span><h1>여행의 즐거움을<br />한 번에 준비하세요.</h1><p className="muted">선택한 이용권과 금액을 확인해 주세요.</p></div>
    <div className="commerce-inline commerce-list-title"><h2>선택한 이용권</h2><span>{items.length}장</span></div>
    <div className="commerce-checkout-items">{items.map(({ item, product, index }) => <div className="commerce-checkout-group glass" key={`${product.id}-${index}`}><div className="commerce-checkout-item"><ProductThumb product={product} /><div><span className="commerce-caption">{product.merchant}</span><h3>{product.title}</h3><b>{formatSol(product.price)} SOL</b>{item.booking && <p className="commerce-caption">{item.booking.date} · 1박 · {item.booking.guests}명</p>}</div><button className="icon-button" aria-label={`${product.title} 빼기`} disabled={buying} onClick={() => { store.setCheckoutItems(store.checkoutItems.filter((_, itemIndex) => itemIndex !== index), store.checkoutRouteId || undefined); setError(''); }}><Icon name="close" size={15} /></button></div>{product.kind === '숙박권' && <div className="commerce-booking-edit"><label><span>체크인</span><input aria-label={`${product.merchant} 체크인 날짜`} type="date" min={futureDate()} value={item.booking?.date || ''} disabled={buying} onChange={event => setBooking(index, event.target.value, item.booking?.guests || 2)} /></label><label><span>인원</span><select aria-label={`${product.merchant} 인원`} value={item.booking?.guests || 2} disabled={buying} onChange={event => setBooking(index, item.booking?.date || futureDate(), Number(event.target.value))}>{[1, 2, 3, 4].map(value => <option key={value} value={value}>{value}명</option>)}</select></label></div>}</div>)}</div>
    <section className="commerce-section glass commerce-wallet"><div className="commerce-inline"><h2><Icon name="wallet" size={19} />Buust 데모 지갑</h2><span className={`commerce-wallet-status ${store.walletConnected ? 'connected' : ''}`}>{store.walletConnected ? '연결됨' : '연결 전'}</span></div><div className="commerce-inline"><p className="muted">사용 가능한 잔액</p><strong>{formatSol(store.balance)} SOL</strong></div>{!store.walletConnected && <button className="btn commerce-full commerce-secondary" disabled={buying} onClick={() => { store.connectWallet(); setError(''); }}>데모 지갑 연결</button>}{store.balance < total && <div className="commerce-topup"><p className="commerce-caption">이용권을 준비하기에 잔액이 조금 부족해요.</p><button className="btn commerce-secondary commerce-full" onClick={() => { store.topUp(); setError(''); }}>데모 잔액 충전</button></div>}</section>
    <section className="commerce-total glass"><div className="commerce-inline"><span className="muted">Buust 혜택</span><span className="commerce-discount">−{formatSol(savings)} SOL</span></div><div className="commerce-total-rule" /><div className="commerce-inline"><b>총 결제 금액</b><strong>{formatSol(total)} <small>SOL</small></strong></div></section>
    {error && <p role="alert" className="commerce-error">{error}</p>}
    <button className="btn btn-primary commerce-full commerce-pay-button" disabled={buying || !store.walletConnected || store.balance < total} onClick={pay}>{buying ? <><span className="commerce-spinner" />이용권 준비 중…</> : <><Icon name="bolt" size={19} />{formatSol(total)} SOL 데모 결제</>}</button>
    <p className="commerce-caption commerce-center">버튼을 누르면 데모 잔액이 차감되고<br />선택한 이용권이 마이 페이지에 발급됩니다.</p><p className="commerce-demo-line"><span className="solana-mini"><i /><i /><i /></span>Agentic Pay · Solana Demo</p>
  </div>;
}

export function TicketDetail({ id, onNavigate }: Navigate & { id: string }) {
  const store = useBuust();
  const ticket = store.tickets.find(value => value.id === id);
  const product = ticket && findProduct(ticket.productId);
  const [confirmUse, setConfirmUse] = useState(false);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');
  const [saved, setSaved] = useState(false);
  if (!store.ready) return <div className="page-content empty-state"><p>이용권을 불러오고 있어요.</p></div>;
  if (!ticket || !product) return <Missing onNavigate={onNavigate} label="이용권을 찾을 수 없어요" />;
  const used = ticket.status === 'used';
  return <div className="page-content commerce-page">
    <section className={`commerce-pass glass ${used ? 'is-used' : ''}`}>
      <div className="commerce-inline"><img src="/assets/brand/logo-lift.png" className="commerce-pass-logo" alt="Buust" /><span className="commerce-pass-status">{used ? '사용 완료' : '사용 가능'}</span></div>
      <div className="commerce-pass-art"><ProductThumb product={product} /></div>
      <span className="eyebrow">YOUR BUSAN MOMENT</span><p className="commerce-merchant">{product.merchant}</p><h1>{product.title}</h1>{discountPercent(product) > 0 && <p className="commerce-pass-off"><b>{discountPercent(product)}%</b> {product.kind === '할인권' ? '매장 할인권' : `할인 이용권 · 정가 ${formatSol(product.originalPrice)} → ${formatSol(product.price)} SOL`}</p>}<p className="muted">{product.benefit}</p>
      <div className="commerce-pass-divider"><i /><span /><i /></div>
      {ticket.booking && <div className="commerce-inline commerce-booking-summary"><span>{ticket.booking.date} · 1박</span><b>{ticket.booking.guests}명</b></div>}
      <div className="commerce-ornament" aria-hidden="true" />
      <span className="commerce-ticket-id">{ticket.id}</span><p className="commerce-caption">데모 이용권 · 매장에서 사용할 수 없습니다</p>
    </section>

    {!used && (confirmUse ? <section className="commerce-section glass"><h2>사용 완료로 변경할까요?</h2><p className="muted">이용권 사용 과정을 체험하는 단계예요.<br />사용 후에는 별점과 후기를 남길 수 있어요.</p><div className="commerce-actions"><button className="btn commerce-secondary" onClick={() => setConfirmUse(false)}>취소</button><button className="btn btn-primary" onClick={() => { store.useTicket(id); setConfirmUse(false); }}>사용 완료로 변경</button></div></section> : <button className="btn btn-primary commerce-full" onClick={() => setConfirmUse(true)}><Icon name="ticket" size={19} />이용권 사용 체험</button>)}

    {used && <section className="commerce-section glass commerce-rate-section"><h2>이번 부산은 어땠나요?</h2><p className="muted">다음 여행자에게 나의 경험을 들려주세요.</p>{ticket.rating || saved ? <div className="commerce-saved-review"><span className="commerce-stars">{'★'.repeat(ticket.rating || rating)}{'☆'.repeat(5 - (ticket.rating || rating))}</span><p>{ticket.review || review || '소중한 별점을 남겼어요.'}</p><span className="commerce-caption"><Icon name="check" size={14} />후기가 저장되었어요</span></div> : <form onSubmit={event => { event.preventDefault(); store.rateTicket(id, rating, review.trim()); setSaved(true); }}><div className="commerce-star-input" aria-label="별점 선택">{[1, 2, 3, 4, 5].map(value => <button key={value} type="button" aria-label={`${value}점`} aria-pressed={rating === value} onClick={() => setRating(value)} className={value <= rating ? 'active' : ''}><Icon name="star" size={29} /></button>)}</div><label className="commerce-review-label" htmlFor="ticket-review">여행 후기 <span className="muted">선택</span></label><textarea id="ticket-review" maxLength={300} placeholder="어떤 순간이 가장 좋았나요?" value={review} onChange={event => setReview(event.target.value)} /><p className="commerce-caption commerce-count">{review.length} / 300</p><button className="btn btn-primary commerce-full" type="submit">후기 남기기</button></form>}</section>}
    <button className="btn commerce-full commerce-secondary" onClick={() => onNavigate('/my')}>내 이용권 목록</button>
  </div>;
}
