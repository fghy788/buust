'use client';

import { useMemo, useRef, useState } from 'react';
import { create as createQr } from 'qrcode';
import { aiRoute, discountPercent, findProduct, formatSol } from '@/lib/data';
import { nationByCode, nationForProfile, type MapNation } from '@/lib/map-nations';
import { checkoutLandmark, isAlleyShop, nationOffer, rememberCheckoutLandmark, roundSol, type NationOffer } from '@/lib/nation-offer';
import { josa } from '@/lib/occupation';
import { findShopLandmark } from '@/lib/shop-landmarks';
import { confirmSeconds, demoWallet, DEMO_NETWORK, mintAddress, NETWORK_FEE_SOL, readReceipt, saveReceipts, shortKey, slotNumber, TOKEN_STANDARD, txSignature, verifyUrl, type ChainReceipt } from '@/lib/solana-demo';
import { useBuust } from '@/lib/store';
import type { CheckoutItem, Product } from '@/lib/types';
import { ProductUgc } from './SocialUgc';
import { Icon } from './Icon';
import { FlagIcon } from './MapOccupation';
import './commerce.css';
import './voucher-flow.css';
import './solana-pay.css';

type Navigate = { onNavigate: (path: string) => void };

function futureDate() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function ProductThumb({ product, className = '' }: { product: Product; className?: string }) {
  return <img className={`commerce-thumb ${product.category === 'hotel' ? 'is-hotel' : ''} ${className}`} src={product.image} alt={product.merchant} />;
}

const SolanaMark = () => <span className="solana-mini" aria-hidden="true"><i /><i /><i /></span>;
const feeText = `${NETWORK_FEE_SOL.toFixed(6)} SOL`;

/** Round 16: why this voucher costs what it does. Your nation leads its landmark (discount applied) or is chasing it. */
function NationReason({ offer, benefit }: { offer?: NationOffer; benefit: string }) {
  if (!offer) return <div className="commerce-benefit glass"><span className="commerce-benefit-icon"><Icon name="ticket" size={21} /></span><div><b>Buust에서 준비하는 작은 혜택</b><p>{benefit}</p></div></div>;
  const { mine, leader, landmark } = offer;
  return <div className={`commerce-benefit glass sp-reason ${offer.leading ? 'is-leading' : 'is-chasing'}`}>
    <span className="commerce-benefit-icon sp-reason-flag"><FlagIcon nation={offer.leading ? mine : leader} size={24} /></span>
    <div>
      {offer.leading
        ? <b>{mine.label} 여행자가 1위인 곳 · <em>{offer.discount}% 할인 적용</em></b>
        : <b>{josa(leader.label, '이', '가')} 1위 · {josa(mine.label, '은', '는')} {offer.behind.toLocaleString('ko-KR')}명 차 추격 중, 역전하면 <em>{offer.discount}%</em></b>}
      <p>{offer.leading ? `${landmark.name} 방문자 1위가 ${mine.label} 여행자라서 결제할 때 바로 빠져요.` : `${landmark.name}에서 ${mine.label} 여행자가 1위가 되면 이 이용권이 ${offer.discount}% 더 싸져요.`}</p>
      <p className="sp-reason-benefit"><Icon name="ticket" size={13} />{benefit}</p>
    </div>
  </div>;
}

/** The shop scans this: the voucher's check page. It is not a payment request and cannot move money. */
function TicketQr({ value }: { value: string }) {
  const { path, size } = useMemo(() => {
    const modules = createQr(value, { errorCorrectionLevel: 'M' }).modules;
    let d = '';
    for (let row = 0; row < modules.size; row++) for (let col = 0; col < modules.size; col++) if (modules.get(row, col)) d += `M${col} ${row}h1v1h-1z`;
    return { path: d, size: modules.size };
  }, [value]);
  return <svg className="sp-qr-code" viewBox={`-2 -2 ${size + 4} ${size + 4}`} shapeRendering="crispEdges" role="img" aria-label="이용권 확인 QR"><rect x={-2} y={-2} width={size + 4} height={size + 4} fill="#fff" /><path d={path} fill="#231d2c" /></svg>;
}

/** Your nation's 1위 discount on a voucher: what was paid (receipt) or today's standing. */
function NationDiscountLine({ nation, discount, landmarkName, more = false, className = '' }: { nation: MapNation; discount: number; landmarkName?: string; more?: boolean; className?: string }) {
  return <span className={`sp-nation-line ${className}`}><FlagIcon nation={nation} size={14} />{nation.label} 여행자 1위 명소 할인 −{discount}%{more && ' 더'}{landmarkName && <small> · {landmarkName}</small>}</span>;
}

function Missing({ onNavigate, label }: Navigate & { label: string }) {
  return <div className="page-content empty-state"><Icon name="ticket" size={36} /><h2>{label}</h2><p className="muted">샵에서 새로운 부산의 즐거움을 찾아보세요.</p><button className="btn btn-primary" onClick={() => onNavigate('/shop')}>샵 둘러보기</button></div>;
}

export function ProductDetail({ id, landmarkId, onNavigate }: Navigate & { id: string; landmarkId?: string }) {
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
  // Your nation depends on the profile (and ?nation=), so wait for the store before showing the reason.
  const mine = store.ready ? nationForProfile(store.profile.nation) : null;
  const offer = mine ? nationOffer(product, mine, landmarkId) : undefined;
  const price = offer?.price ?? product.price;
  const totalSaving = Math.max(0, Math.round((1 - price / product.originalPrice) * 100));

  function buy() {
    if (!product) return;
    if (isStay && (!date || date < futureDate())) { setError('체크인 날짜는 내일 이후로 선택해 주세요.'); return; }
    const item: CheckoutItem = { productId: product.id };
    if (isStay) item.booking = { date, guests };
    rememberCheckoutLandmark(product.id, landmarkId);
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
      <p className="commerce-merchant">{product.merchant}{isAlleyShop(product) && <span className="sp-alley-badge">골목 가게</span>}</p>
      <h1>{product.title}</h1>
      <p className="muted commerce-description">{product.description}</p>
      <div className="commerce-price-row"><span className="commerce-discount">{product.kind==='할인권'?'할인권 가격':totalSaving > 0 ? `${totalSaving}%` : 'DEMO'}</span><strong>{formatSol(price)} <small>SOL</small></strong>{product.originalPrice > price && <del>{formatSol(product.originalPrice)} SOL</del>}</div>
      {offer && offer.applied > 0 && <p className="sp-price-break">{saving > 0 && <>기본 혜택 {saving}% · </>}<FlagIcon nation={offer.mine} size={13} /><b>{offer.mine.label} 1위 할인 {offer.applied}% 더</b></p>}
    </div>

    <NationReason offer={offer} benefit={product.benefit} />
    <p className="sp-merchant-line"><Icon name="shop" size={14} />가게는 카드 수수료 없이 바로 정산받아요 · 데모</p>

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
      <ProductUgc kind={isHotel ? 'hotel' : product.category === 'cafe' ? 'cafe' : 'food'} />
    </section>}

    {showRoutePicker && <section className="commerce-section glass commerce-route-picker"><div className="commerce-inline"><h2>어느 일정에 추가할까요?</h2><button className="icon-button" aria-label="일정 선택 닫기" onClick={() => setShowRoutePicker(false)}><Icon name="close" size={17} /></button></div><p className="commerce-caption">{route.title}</p><label className="commerce-field"><span>방문지</span><select aria-label="추가할 방문지" value={stopIndex} onChange={event => setStopIndex(Number(event.target.value))}>{route.stops.map((stop, index) => <option key={stop.id} value={index}>{stop.name}</option>)}</select></label><button className="btn btn-primary commerce-full" onClick={addToRoute}>이 방문지에 추가</button></section>}
    {error && <p role="alert" className="commerce-error">{error}</p>}
    <div className="commerce-actions"><button className="btn commerce-secondary" onClick={() => setShowRoutePicker(value => !value)}><Icon name="plus" size={17} />일정에 담기</button><button className="btn btn-primary" onClick={buy}>이용권 구매</button></div>
    <p className="commerce-demo-line"><SolanaMark />Solana Pay · 데모 상품</p>
  </div>;
}

type Issued = { id: string; receipt?: ChainReceipt; withFee?: boolean };

/** Round 16: one minted voucher on the "NFT 이용권 발급 완료" receipt. */
function MintReceipt({ id, receipt, withFee = false, onNavigate }: Navigate & Issued) {
  const store = useBuust();
  const ticket = store.tickets.find(value => value.id === id);
  const product = ticket && findProduct(ticket.productId);
  if (!product) return null;
  const nation = receipt && receipt.discount > 0 ? nationByCode(receipt.nation) : undefined;
  const landmark = receipt?.landmarkId ? findShopLandmark(receipt.landmarkId) : undefined;
  const base = discountPercent(product);
  const paid = receipt?.paid ?? product.price;
  // Show the list price struck through so both lines add up: 정가 → 기본 혜택 → 나라 1위 할인 더.
  const listPrice = Math.max(product.originalPrice, receipt?.base ?? product.price);
  const voucherOff = product.kind === '할인권';
  return <article className="sp-receipt glass">
    <div className="sp-receipt-top"><ProductThumb product={product} /><span><small>{product.merchant}</small><b>{product.title}</b><em className="sp-badge"><Icon name="check" size={11} strokeWidth={2.4} />양도 불가 NFT</em></span></div>
    <dl className="sp-rows">
      <div><dt>민트 주소</dt><dd className="sp-mono">{shortKey(mintAddress(id), 6, 6)}</dd></div>
      <div><dt>거래 서명</dt><dd className="sp-mono">{shortKey(txSignature(id, 'mint'), 8, 6)}</dd></div>
      <div><dt>네트워크</dt><dd>{DEMO_NETWORK}</dd></div>
      <div><dt>확정</dt><dd><b className="sp-fast">{confirmSeconds(id)}초</b> · 슬롯 {slotNumber(id).toLocaleString('en-US')}</dd></div>
      <div><dt>할인</dt><dd className="sp-discounts">{base > 0 && <span>{voucherOff ? `가게에서 쓰는 ${base}% 할인권` : `기본 혜택 −${base}%`}</span>}{nation && <NationDiscountLine nation={nation} discount={receipt!.discount} landmarkName={landmark?.name} more={base > 0 && !voucherOff} />}{base <= 0 && !nation && <span>일반 가격</span>}</dd></div>
      {withFee && <div><dt>네트워크 수수료</dt><dd>{feeText}</dd></div>}
      <div><dt>낸 금액</dt><dd><b>{formatSol(paid)} SOL</b>{listPrice > paid && <del>{formatSol(listPrice)}</del>}</dd></div>
    </dl>
    <button className="sp-receipt-open" onClick={() => onNavigate(`/my/tickets/${id}`)}>이용권 QR 보기<Icon name="chevron-right" size={16} /></button>
  </article>;
}

export function CheckoutScreen({ onNavigate }: Navigate) {
  const store = useBuust();
  const lock = useRef(false);
  const [buying, setBuying] = useState(false);
  const [sheet, setSheet] = useState<'closed' | 'review' | 'signing'>('closed');
  const [error, setError] = useState('');
  const [issued, setIssued] = useState<Issued[] | null>(null);
  // The checkout page renders only after the store is ready, so storage hints are safe to read here.
  const mine = store.ready ? nationForProfile(store.profile.nation) : null;
  const items = store.checkoutItems.flatMap((item, index) => {
    const product = findProduct(item.productId);
    if (!product) return [];
    const offer = mine ? nationOffer(product, mine, checkoutLandmark(product.id)) : undefined;
    return [{ item, product, index, offer, price: offer?.price ?? product.price }];
  });
  const total = roundSol(items.reduce((sum, { price }) => sum + price, 0));
  const savings = items.reduce((sum, { product }) => sum + Math.max(0, product.originalPrice - product.price), 0);
  const nationSavings = roundSol(items.reduce((sum, { product, price }) => sum + (product.price - price), 0));
  const merchants = [...new Set(items.map(({ product }) => product.merchant))];
  const payee = merchants.length > 1 ? `${merchants[0]} 외 ${merchants.length - 1}곳` : merchants[0] || 'Buust';

  function setBooking(index: number, date: string, guests: number) {
    store.setCheckoutItems(store.checkoutItems.map((item, itemIndex) => itemIndex === index ? { ...item, booking: { date, guests } } : item), store.checkoutRouteId || undefined);
    setError('');
  }

  async function pay() {
    if (lock.current || !items.length || !mine) return;
    lock.current = true; setBuying(true); setSheet('signing'); setError('');
    try {
      // Demo: the wallet signs, then the block confirms. Nothing is sent to a chain.
      await new Promise(resolve => setTimeout(resolve, 900));
      const prices = new Map(items.map(({ product, price }) => [product.id, price]));
      const result = store.purchase(productId => prices.get(productId) ?? Number.NaN);
      if (result.ok) {
        const ids = result.ticketIds || [];
        const receipts: Record<string, ChainReceipt> = {};
        ids.forEach((ticketId, index) => {
          const line = items.find(value => value.index === index);
          if (line) receipts[ticketId] = { nation: mine.code, discount: line.offer?.applied ?? 0, ...(line.offer ? { landmarkId: line.offer.landmark.id } : {}), paid: line.price, base: line.product.price };
        });
        saveReceipts(receipts);
        setIssued(ids.map(ticketId => ({ id: ticketId, receipt: receipts[ticketId] })));
      } else setError(result.error || '결제를 완료하지 못했어요. 다시 확인해 주세요.');
    } catch { setError('결제 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.'); }
    finally { lock.current = false; setBuying(false); setSheet('closed'); }
  }

  if (issued) {
    const paid = roundSol(issued.reduce((sum, { id, receipt }) => {
      const ticket = store.tickets.find(value => value.id === id);
      return sum + (receipt?.paid ?? findProduct(ticket?.productId || '')?.price ?? 0);
    }, 0));
    return <div className="page-content commerce-page commerce-success sp-success">
      <div className="commerce-success-orb"><Icon name="check" size={35} strokeWidth={2} /></div><span className="eyebrow">MINTED WITH SOLANA PAY · DEMO</span><h1>NFT 이용권 발급 완료</h1><p className="muted">이용권 {issued.length}장이 내 지갑에 들어왔어요.<br />가게에서는 QR만 보여주면 돼요.</p>
      <div className="commerce-issued-list">{issued.map(value => <MintReceipt key={value.id} {...value} withFee={issued.length === 1} onNavigate={onNavigate} />)}</div>
      {issued.length > 1 && <section className="commerce-total glass sp-paid"><div className="commerce-inline"><span className="muted">네트워크 수수료</span><span>{feeText}</span></div><div className="commerce-total-rule" /><div className="commerce-inline"><b>결제한 금액</b><strong>{formatSol(paid)} <small>SOL</small></strong></div></section>}
      <button className="btn btn-primary commerce-full" onClick={() => onNavigate('/my')}>내 이용권으로</button><button className="btn commerce-full" onClick={() => onNavigate('/')}>다른 장소 둘러보기</button><p className="commerce-demo-line"><SolanaMark />데모 거래, 실제 체인에 기록되지 않음</p>
    </div>;
  }

  if (!store.ready) return <div className="page-content empty-state"><p>이용권을 불러오고 있어요.</p></div>;
  if (!items.length) return <Missing onNavigate={onNavigate} label="아직 담은 이용권이 없어요" />;

  return <div className="page-content commerce-page">
    <div className="commerce-checkout-heading"><span className="eyebrow">ONE TAP, MORE BUSAN</span><h1>여행의 즐거움을<br />한 번에 준비하세요.</h1><p className="muted">선택한 이용권과 금액을 확인해 주세요.</p></div>
    <div className="commerce-inline commerce-list-title"><h2>선택한 이용권</h2><span>{items.length}장</span></div>
    <div className="commerce-checkout-items">{items.map(({ item, product, index, offer, price }) => <div className="commerce-checkout-group glass" key={`${product.id}-${index}`}><div className="commerce-checkout-item"><ProductThumb product={product} /><div><span className="commerce-caption">{product.merchant}</span><h3>{product.title}</h3><b>{formatSol(price)} SOL</b>{price < product.price && <del className="sp-del">{formatSol(product.price)}</del>}{offer && offer.applied > 0 && <span className="sp-chip"><FlagIcon nation={offer.mine} size={12} />{offer.landmark.name} 1위 −{offer.applied}%</span>}{item.booking && <p className="commerce-caption">{item.booking.date} · 1박 · {item.booking.guests}명</p>}</div><button className="icon-button" aria-label={`${product.title} 빼기`} disabled={buying} onClick={() => { store.setCheckoutItems(store.checkoutItems.filter((_, itemIndex) => itemIndex !== index), store.checkoutRouteId || undefined); setError(''); }}><Icon name="close" size={15} /></button></div>{product.kind === '숙박권' && <div className="commerce-booking-edit"><label><span>체크인</span><input aria-label={`${product.merchant} 체크인 날짜`} type="date" min={futureDate()} value={item.booking?.date || ''} disabled={buying} onChange={event => setBooking(index, event.target.value, item.booking?.guests || 2)} /></label><label><span>인원</span><select aria-label={`${product.merchant} 인원`} value={item.booking?.guests || 2} disabled={buying} onChange={event => setBooking(index, item.booking?.date || futureDate(), Number(event.target.value))}>{[1, 2, 3, 4].map(value => <option key={value} value={value}>{value}명</option>)}</select></label></div>}</div>)}</div>
    <section className="commerce-section glass commerce-wallet"><div className="commerce-inline"><h2><Icon name="wallet" size={19} />Buust 데모 지갑</h2><span className={`commerce-wallet-status ${store.walletConnected ? 'connected' : ''}`}>{store.walletConnected ? '연결됨' : '연결 전'}</span></div><div className="commerce-inline"><p className="muted">사용 가능한 잔액</p><strong>{formatSol(store.balance)} SOL</strong></div>{!store.walletConnected && <button className="btn commerce-full commerce-secondary" disabled={buying} onClick={() => { store.connectWallet(); setError(''); }}>데모 지갑 연결</button>}{store.balance < total && <div className="commerce-topup"><p className="commerce-caption">이용권을 준비하기에 잔액이 조금 부족해요.</p><button className="btn commerce-secondary commerce-full" onClick={() => { store.topUp(); setError(''); }}>데모 잔액 충전</button></div>}</section>
    <section className="commerce-total glass"><div className="commerce-inline"><span className="muted">기본 혜택</span><span className="commerce-discount">−{formatSol(savings)} SOL</span></div>{mine && nationSavings > 0 && <div className="commerce-inline sp-total-nation"><span className="muted"><FlagIcon nation={mine} size={13} />{mine.label} 1위 명소 할인</span><span className="commerce-discount">−{formatSol(nationSavings)} SOL</span></div>}<div className="commerce-inline sp-total-fee"><span className="muted">네트워크 수수료</span><span>≈ {feeText}</span></div><div className="commerce-total-rule" /><div className="commerce-inline"><b>총 결제 금액</b><strong>{formatSol(total)} <small>SOL</small></strong></div></section>
    {error && <p role="alert" className="commerce-error">{error}</p>}
    <button className="btn btn-primary commerce-full commerce-pay-button sp-pay-button" disabled={buying || !store.walletConnected || store.balance < total} onClick={() => { setError(''); setSheet('review'); }}><SolanaMark />Solana Pay로 {formatSol(total)} SOL 결제</button>
    <p className="commerce-caption commerce-center">버튼을 누르면 지갑 승인 창이 열려요.<br />승인하면 NFT 이용권이 바로 발급돼요.</p><p className="commerce-demo-line"><SolanaMark />Solana Pay · 데모 거래, 실제 체인에 기록되지 않음</p>

    {sheet !== 'closed' && <div className="sheet-backdrop sp-backdrop" onClick={() => { if (sheet === 'review') setSheet('closed'); }}>
      <div className="bottom-sheet sp-sheet" role="dialog" aria-modal="true" aria-label="Solana Pay 결제 승인" onClick={event => event.stopPropagation()}>
        <span className="sp-sheet-handle" aria-hidden="true" />
        <div className="commerce-inline sp-sheet-head"><span className="sp-logo"><SolanaMark />Solana Pay</span><span className="sp-network">{DEMO_NETWORK}</span></div>
        <p className="sp-request">결제 승인 요청</p>
        <h2 className="sp-payee">{payee}</h2>
        <strong className="sp-amount">{formatSol(total)} <small>SOL</small></strong>
        <dl className="sp-rows">
          <div><dt>네트워크 수수료</dt><dd>≈ {feeText}</dd></div>
          <div><dt>보내는 지갑</dt><dd><span className="sp-mono">{shortKey(demoWallet)}</span> · Buust 데모 지갑</dd></div>
          <div><dt>받는 것</dt><dd>NFT 이용권 {items.length}장 · 양도 불가</dd></div>
          {mine && nationSavings > 0 && <div><dt>나라 1위 할인</dt><dd className="sp-pink"><FlagIcon nation={mine} size={13} />−{formatSol(nationSavings)} SOL 적용됨</dd></div>}
        </dl>
        {sheet === 'signing'
          ? <div className="sp-signing" role="status"><span className="commerce-spinner" />지갑에서 서명하고 있어요…</div>
          : <div className="commerce-actions sp-sheet-actions"><button className="btn commerce-secondary" onClick={() => setSheet('closed')}>취소</button><button className="btn btn-primary" onClick={pay}>승인</button></div>}
        <p className="sp-demo-note">데모 거래, 실제 체인에 기록되지 않음</p>
      </div>
    </div>}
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
  // What was paid at checkout; seeded demo vouchers have no receipt, so show today's standing instead.
  const receipt = readReceipt(id);
  const now = receipt ? undefined : nationOffer(product, nationForProfile(store.profile.nation));
  const paidNation = receipt && receipt.discount > 0 ? nationByCode(receipt.nation) : now && now.applied > 0 ? now.mine : undefined;
  const paidDiscount = receipt ? receipt.discount : now?.applied ?? 0;
  const paidLandmark = receipt?.landmarkId ? findShopLandmark(receipt.landmarkId)?.name : now?.landmark.name;
  return <div className="page-content commerce-page">
    <section className={`commerce-pass glass ${used ? 'is-used' : ''}`}>
      <div className="commerce-inline"><img src="/assets/brand/logo-lift.png" className="commerce-pass-logo" alt="Buust" /><span className="commerce-pass-status">{used ? '사용 완료' : '사용 가능'}</span></div>
      <div className="commerce-pass-art"><ProductThumb product={product} /></div>
      <span className="eyebrow">YOUR BUSAN MOMENT</span><p className="commerce-merchant">{product.merchant}</p><h1>{product.title}</h1>{discountPercent(product) > 0 && <p className="commerce-pass-off"><b>{discountPercent(product)}%</b> {product.kind === '할인권' ? '매장 할인권' : `할인 이용권 · 정가 ${formatSol(product.originalPrice)} → ${formatSol(product.price)} SOL`}</p>}{paidNation && <p className="sp-pass-nation"><NationDiscountLine nation={paidNation} discount={paidDiscount} landmarkName={paidLandmark} />{receipt && <small>{formatSol(receipt.paid)} SOL 결제</small>}</p>}<p className="muted">{product.benefit}</p>
      <div className="commerce-pass-divider"><i /><span /><i /></div>
      {ticket.booking && <div className="commerce-inline commerce-booking-summary"><span>{ticket.booking.date} · 1박</span><b>{ticket.booking.guests}명</b></div>}
      <div className={`sp-qr ${used ? 'is-used' : ''}`}>
        <b className="sp-qr-title">{used ? '사용이 끝난 이용권이에요' : '가게에서 이 QR을 보여주세요'}</b>
        <div className="sp-qr-box"><TicketQr value={verifyUrl(id)} />{used && <span className="sp-qr-stamp">사용 완료</span>}</div>
        <p className="commerce-caption">{used ? '가게가 찍어도 사용 완료로 확인돼요.' : '가게가 찍으면 이 이용권이 내 지갑에 있는지 확인해요.'}</p>
      </div>
      <span className="commerce-ticket-id">{ticket.id}</span><p className="commerce-caption">데모 이용권 · 매장에서 사용할 수 없습니다</p>
    </section>

    <section className="commerce-section glass sp-chain">
      <div className="commerce-inline"><h2><SolanaMark />온체인 정보</h2><span className="sp-network">{DEMO_NETWORK}</span></div>
      <dl className="sp-rows">
        <div><dt>민트 주소</dt><dd className="sp-mono">{shortKey(mintAddress(id), 6, 6)}</dd></div>
        <div><dt>소유 지갑</dt><dd><span className="sp-mono">{shortKey(demoWallet)}</span> · 내 지갑</dd></div>
        <div><dt>토큰</dt><dd><span className="sp-badge">양도 불가</span>{TOKEN_STANDARD}</dd></div>
        <div><dt>발급 거래</dt><dd><span className="sp-mono">{shortKey(txSignature(id, 'mint'), 8, 6)}</span> · {confirmSeconds(id)}초</dd></div>
        {used && <div className="is-new"><dt>사용 기록 거래</dt><dd><span className="sp-mono">{shortKey(txSignature(id, 'use'), 8, 6)}</span> · {confirmSeconds(id, 'use')}초</dd></div>}
      </dl>
      <p className="sp-demo-note">데모 거래, 실제 체인에 기록되지 않음</p>
    </section>

    {!used && (confirmUse ? <section className="commerce-section glass"><h2>사용 완료로 변경할까요?</h2><p className="muted">이용권 사용 과정을 체험하는 단계예요.<br />사용하면 온체인 정보에 사용 기록 거래가 남아요.</p><div className="commerce-actions"><button className="btn commerce-secondary" onClick={() => setConfirmUse(false)}>취소</button><button className="btn btn-primary" onClick={() => { store.useTicket(id); setConfirmUse(false); }}>사용 완료로 변경</button></div></section> : <button className="btn btn-primary commerce-full" onClick={() => setConfirmUse(true)}><Icon name="ticket" size={19} />이용권 사용 체험</button>)}

    {used && <section className="commerce-section glass commerce-rate-section"><h2>이번 부산은 어땠나요?</h2><p className="muted">다음 여행자에게 나의 경험을 들려주세요.</p>{ticket.rating || saved ? <div className="commerce-saved-review"><span className="commerce-stars">{'★'.repeat(ticket.rating || rating)}{'☆'.repeat(5 - (ticket.rating || rating))}</span><p>{ticket.review || review || '소중한 별점을 남겼어요.'}</p><span className="commerce-caption"><Icon name="check" size={14} />후기가 저장되었어요</span></div> : <form onSubmit={event => { event.preventDefault(); store.rateTicket(id, rating, review.trim()); setSaved(true); }}><div className="commerce-star-input" aria-label="별점 선택">{[1, 2, 3, 4, 5].map(value => <button key={value} type="button" aria-label={`${value}점`} aria-pressed={rating === value} onClick={() => setRating(value)} className={value <= rating ? 'active' : ''}><Icon name="star" size={29} /></button>)}</div><label className="commerce-review-label" htmlFor="ticket-review">여행 후기 <span className="muted">선택</span></label><textarea id="ticket-review" maxLength={300} placeholder="어떤 순간이 가장 좋았나요?" value={review} onChange={event => setReview(event.target.value)} /><p className="commerce-caption commerce-count">{review.length} / 300</p><button className="btn btn-primary commerce-full" type="submit">후기 남기기</button></form>}</section>}
    <button className="btn commerce-full commerce-secondary" onClick={() => onNavigate('/my')}>내 이용권 목록</button>
  </div>;
}
