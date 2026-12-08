'use client';

import { useRef, useState } from 'react';
import { useBuust } from '@/lib/store';
import { travelRoutes, courses, findPlace, formatSol } from '@/lib/data';
import { createSharePosters, shareDetails, SHARE_PRICE_NOTE } from '@/lib/share-poster';
import { shareStanding } from '@/lib/share-standing';
import { RouteMap } from './BusanMap';
import { Icon } from './Icon';
import { FlagIcon } from './MapOccupation';
import { ShareSocial } from './ShareSocial';
import './share-details.css';

export function ShareScreen({ id, onNavigate }: { id: string; onNavigate: (path: string) => void }) {
  const store = useBuust();
  const route = store.savedRoutes.find(item => item.id === id) || travelRoutes.find(item => item.id === id) || courses.find(item => item.id === id) || (store.currentRoute?.id === id ? store.currentRoute : null);
  const [title, setTitle] = useState(route?.title || '나의 부산');
  const [description, setDescription] = useState(route?.subtitle || '');
  const [review, setReview] = useState(route?.review || '부산에서 발견한 나만의 순간.');
  const [photo, setPhoto] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const map = useRef<HTMLDivElement>(null);

  if (!route) return <div className="empty-state"><h2>공유할 루트를 먼저 선택해주세요.</h2><button className="btn btn-primary" onClick={() => onNavigate('/travel')}>루트 둘러보기</button></div>;

  const activeRoute = { ...route, title, subtitle: description, review };
  const details = shareDetails(activeRoute);
  const standing = shareStanding(store.profile, activeRoute.stops.length, store.checkins);

  async function download() {
    setSaving(true);
    setMessage('');
    try {
      const posters = await createSharePosters({ route: activeRoute, author: store.profile.name, photo, mapSvg: map.current?.querySelector('svg') || null, standing });
      for (const [index, blob] of posters.entries()) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = posters.length === 1 ? 'buust-my-journey.png' : `buust-my-journey-${index + 1}.png`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      }
      store.saveRoute(activeRoute);
      setMessage(posters.length === 1 ? '가격과 설명을 담은 공유 이미지가 저장됐어요.' : `긴 일정은 ${posters.length}장의 공유 이미지로 저장했어요.`);
    } catch {
      setMessage('이미지 저장에 실패했어요. 다시 시도해주세요.');
    } finally {
      setSaving(false);
    }
  }

  return <div className="page-content share-screen">
    <span className="eyebrow">MAKE IT YOUR MEMORY</span><h1>여행을 한 장에 담아요.</h1><p className="muted">이동 경로부터 설명과 이용권 가격까지 함께 담아요.</p>
    <div className="share-poster glass">
      <img className="share-brand" src="/assets/brand/logo-lift.png" alt="Buust" />
      <span className="eyebrow">MY BUSAN JOURNEY</span><h2>{title}</h2>
      {description && <p className="share-description">{description}</p>}
      <div className="share-route-meta"><span>{activeRoute.stops.length}곳</span><span>{activeRoute.duration}</span></div>
      {store.ready && <p className="share-standing"><FlagIcon nation={standing.nation} size={20} /><strong>{standing.name}</strong><span>· {standing.line}</span><small>데모</small></p>}
      <div ref={map}><RouteMap route={activeRoute} /></div>
      <section className="share-cost-summary" aria-label="공유 이용권 가격 합계">
        <div><span>선택한 이용권 {details.count}장</span><strong>{formatSol(details.total)} <small>SOL</small></strong></div>
        <p>{details.count ? SHARE_PRICE_NOTE : '선택한 이용권이 없어요. 방문 비용은 별도예요.'}</p>
      </section>
      <div className="share-stops">{details.stops.map(({ stop, offers }) => <section className="share-stop" key={stop.id}>
        <div className="share-stop-heading"><img src={findPlace(stop.placeId)?.image} alt="" loading="lazy" /><h3>{stop.name}</h3><span>{stop.minutes}분</span></div>
        {stop.note && <p className="share-stop-note">{stop.note}</p>}
        {offers.map((product, index) => <div className="share-offer" key={`${product.id}-${index}`}>
          <div className="share-offer-heading"><span>{product.kind} · {product.merchant}</span><strong>{formatSol(product.price)} <small>SOL</small></strong></div>
          <h4>{product.title}</h4><p>{product.description}</p>
        </div>)}
      </section>)}</div>
      {review && <blockquote className="share-review"><span>여행 후기</span><p>{review}</p></blockquote>}
      {photo && <img className="share-user-photo" src={photo} alt="추가한 여행 사진" />}
      <small>{store.profile.name}의 부산 · {activeRoute.stops.length}곳</small>
    </div>
    <label className="field-label">여행 제목<input className="form-input" value={title} maxLength={80} onChange={event => setTitle(event.target.value)} /></label>
    <label className="field-label">여행 설명<textarea className="form-input" rows={2} maxLength={160} value={description} onChange={event => setDescription(event.target.value)} /></label>
    <label className="field-label">나의 한 줄 후기<textarea className="form-input" rows={3} maxLength={1500} value={review} onChange={event => setReview(event.target.value)} /></label>
    <input ref={input} type="file" accept="image/*" hidden onChange={event => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { setMessage('이미지 파일을 선택해주세요.'); return; }
      if (file.size > 8 * 1024 * 1024) { setMessage('8MB 이하의 사진을 선택해주세요.'); return; }
      const reader = new FileReader();
      reader.onload = () => setPhoto(String(reader.result));
      reader.readAsDataURL(file);
    }} />
    <div className="share-actions"><button className="btn glass" onClick={() => input.current?.click()}><Icon name="plus" size={16} />사진 {photo ? '변경' : '추가'}</button><button className="btn btn-primary" disabled={saving || !title.trim()} onClick={download}><Icon name="download" size={17} />{saving ? '이미지 만드는 중…' : '이미지 저장'}</button></div>
    {message && <p role="status" className="feedback-message">{message}</p>}
    {store.ready && <ShareSocial route={activeRoute} standing={standing} mapRef={map} onShared={() => store.saveRoute(activeRoute)} />}
  </div>;
}
