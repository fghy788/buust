'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { mapAttractions, selectMapPlaces } from '@/lib/map-places';
import type { Place, Stop } from '@/lib/types';
import { Icon } from './Icon';
import './attraction-picker.css';

type AttractionPickerProps = {
  stops: Stop[];
  onAdd: (place: Place, afterStopId: string | null) => void;
  onClose: () => void;
};

const attractionIds = new Set(mapAttractions.map(place => place.id));
const districts = [...new Set(mapAttractions.map(place => place.district))].sort((a, b) => a.localeCompare(b, 'ko'));
const MAX_STOPS = 24;

export function AttractionPicker({ stops, onAdd, onClose }: AttractionPickerProps) {
  const titleId = useId();
  const dialog = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState('전체');
  const [limit, setLimit] = useState(12);
  const [afterStopId, setAfterStopId] = useState<string | null>(() => stops.at(-1)?.id ?? null);
  const addedIds = useMemo(() => new Set(stops.map(stop => stop.placeId)), [stops]);
  const full = stops.length >= MAX_STOPS;
  const insertionId = afterStopId && stops.some(stop => stop.id === afterStopId) ? afterStopId : null;
  const results = useMemo(() => (query.trim() ? selectMapPlaces(query) : mapAttractions)
    .filter(place => attractionIds.has(place.id) && (district === '전체' || place.district === district)), [query, district]);

  useEffect(() => {
    const sheet = dialog.current;
    if (!sheet) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const content = sheet.closest<HTMLElement>('.phone-frame')?.querySelector<HTMLElement>('.app-content');
    const overflow = content?.style.overflow;
    if (content) content.style.overflow = 'hidden';
    const focusable = () => Array.from(sheet.querySelectorAll<HTMLElement>(
      'button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],[tabindex]:not([tabindex="-1"])',
    )).filter(element => element.getClientRects().length > 0);
    const focusFirst = () => (focusable()[0] || sheet).focus({ preventScroll: true });
    focusFirst();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.isComposing) {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      } else if (event.key === 'Tab') {
        const nodes = focusable(), first = nodes[0], last = nodes.at(-1);
        const active = document.activeElement;
        if (!first) { event.preventDefault(); sheet.focus(); return; }
        if (event.shiftKey && (active === first || active === sheet || !sheet.contains(active))) {
          event.preventDefault(); last?.focus();
        } else if (!event.shiftKey && (active === last || active === sheet || !sheet.contains(active))) {
          event.preventDefault(); first.focus();
        }
      }
    };
    const containFocus = (event: FocusEvent) => {
      if (event.target instanceof Node && !sheet.contains(event.target)) focusFirst();
    };
    document.addEventListener('keydown', keydown);
    document.addEventListener('focusin', containFocus);
    return () => {
      document.removeEventListener('keydown', keydown);
      document.removeEventListener('focusin', containFocus);
      if (content) content.style.overflow = overflow || '';
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [onClose]);

  function resetList() {
    setLimit(12);
    list.current?.scrollTo({ top: 0 });
  }

  return <div className="sheet-backdrop attraction-picker-backdrop" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialog} className="bottom-sheet attraction-picker-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
      <div className="attraction-picker-controls">
        <div className="sheet-handle" aria-hidden="true"/>
        <div className="attraction-picker-heading"><div><span className="eyebrow">ONE MORE PLACE</span><h2 id={titleId}>관광지 추가</h2></div><button type="button" className="icon-button glass" onClick={onClose} aria-label="관광지 선택 닫기"><Icon name="close"/></button></div>
        <label className="attraction-picker-position"><span>추가 위치</span><select aria-label="추가 위치" value={insertionId || ''} onChange={event => setAfterStopId(event.target.value || null)}><option value="">맨 앞에 추가</option>{stops.map(stop => <option key={stop.id} value={stop.id}>{stop.name} 다음에 추가</option>)}</select></label>
        <label className="attraction-picker-search glass"><Icon name="search" size={17}/><input aria-label="일정에 추가할 관광지 검색" placeholder="관광지 이름이나 지역 검색" value={query} onChange={event => { setQuery(event.target.value); resetList(); }}/>{query && <button type="button" className="icon-button" aria-label="관광지 검색어 지우기" onClick={() => { setQuery(''); resetList(); }}><Icon name="close" size={15}/></button>}</label>
        <div className="attraction-picker-filter"><label><span>지역</span><select aria-label="관광지 지역 선택" value={district} onChange={event => { setDistrict(event.target.value); resetList(); }}><option value="전체">부산 전체</option>{districts.map(area => <option key={area} value={area}>{area}</option>)}</select></label><span role="status">{results.length}곳 · 현재 {stops.length}/{MAX_STOPS}</span></div>
        {full && <p className="attraction-picker-limit" role="status">한 일정에는 관광지를 최대 24곳까지 추가할 수 있어요.</p>}
      </div>
      <div ref={list} className="attraction-picker-scroll">
        <div className="attraction-picker-list">{results.slice(0, limit).map(place => {
          const added = addedIds.has(place.id);
          return <article className={`attraction-picker-card glass${added ? ' is-added' : ''}`} key={place.id}>
            <img src={place.image} alt="" width={54} height={58} loading="lazy" className={place.image.startsWith('/assets/landmarks/') ? 'is-landmark' : ''}/>
            <div className="attraction-picker-copy"><span>{place.district} · {place.category}</span><h3>{place.name}</h3><p>{place.description}</p></div>
            <button type="button" className="attraction-picker-add" disabled={added || full} aria-label={`${place.name} 일정에 추가`} onClick={() => { if (!added && !full) onAdd(place, insertionId); }}><Icon name={added ? 'check' : 'plus'} size={15}/><span>{added ? '추가됨' : '추가'}</span></button>
          </article>;
        })}</div>
        {!results.length && <div className="attraction-picker-empty"><Icon name="search" size={27}/><h3>일치하는 관광지가 없어요</h3><p>장소 이름이나 지역을 바꿔보세요.</p><button type="button" className="btn glass" onClick={() => { setQuery(''); setDistrict('전체'); resetList(); }}>전체 관광지 보기</button></div>}
        {results.length > limit && <button type="button" className="btn glass attraction-picker-more" onClick={() => setLimit(count => count + 12)}>관광지 {Math.min(12, results.length - limit)}곳 더 보기<Icon name="chevron-down" size={16}/></button>}
      </div>
    </section>
  </div>;
}
