'use client';

import { useEffect, useRef, useState } from 'react';
import type { Place } from '@/lib/types';
import { getMapNation } from '@/lib/map-nations';
import { Icon } from './Icon';

export function MapPlacesList({ places, onSelect, onClose }: {
  places: Place[];
  onSelect: (place: Place) => void;
  onClose: () => void;
}) {
  const [limit, setLimit] = useState(20);
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const panel = dialog.current;
    const focusable = () => Array.from(panel?.querySelectorAll<HTMLElement>('button:not(:disabled), [tabindex="0"]') || []);
    focusable()[0]?.focus({ preventScroll: true });
    function keyboard(event: KeyboardEvent) {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key !== 'Tab') return;
      const nodes = focusable(), first = nodes[0], last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
    document.addEventListener('keydown', keyboard);
    return () => { document.removeEventListener('keydown', keyboard); previous?.focus({ preventScroll: true }); };
  }, [onClose]);

  return <div className="map-list-backdrop" onClick={onClose}>
    <div ref={dialog} className="map-places-list" role="dialog" aria-modal="true" aria-label="지도 관광지 목록" onClick={event => event.stopPropagation()}>
      <header><div><span>가까이 둘러보기</span><h2>관광지 {places.length}곳</h2></div><button className="icon-button" aria-label="관광지 목록 닫기" onClick={onClose}><Icon name="close" size={18} /></button></header>
      <div className="map-places-scroll">
        {places.slice(0, limit).map(place => <button key={place.id} className="map-place-row" onClick={() => onSelect(place)}>
          <span className="map-list-art"><img src={place.image} alt="" loading="lazy" width={42} height={42} /><span className="map-list-flag" role="img" aria-label={`${getMapNation(place).label} 국기 · 데모`} data-country-flag={getMapNation(place).flag}>{getMapNation(place).flag}</span></span>
          <span><strong>{place.name}</strong><small>{place.district} · {place.category}</small></span>
          <Icon name="chevron-right" size={16} />
        </button>)}
        {limit < places.length && <button className="btn map-list-more" onClick={() => setLimit(value => value + 20)}>관광지 더 보기 <Icon name="plus" size={14} /></button>}
        {!places.length && <p className="muted">검색 결과가 없어요.</p>}
      </div>
    </div>
  </div>;
}
