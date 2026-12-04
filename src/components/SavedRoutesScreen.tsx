'use client';

import { findPlace } from '@/lib/data';
import { useBuust } from '@/lib/store';
import { EmptyScreen } from './EmptyScreen';
import { Icon } from './Icon';
import { RouteDeleteButton } from './RouteDeleteButton';

export function SavedRoutesScreen({ onNavigate }: { onNavigate: (path: string) => void }) {
  const store = useBuust();
  if (!store.ready) return <div className="empty-state" role="status">저장한 일정을 불러오고 있어요.</div>;

  return <div className="page-content">
    <span className="eyebrow">YOUR COLLECTION</span><h1>저장한 일정</h1>
    <p className="muted">다음 여행의 시작은 여기서.</p>
    <div className="saved-list">
      {store.savedRoutes.length ? store.savedRoutes.map(route => (
        <article className="glass saved-row route-saved-row" key={route.id}>
          <button type="button" className="route-saved-open" aria-label={`${route.title} 코스 열기`} onClick={() => { store.setCurrentRoute(route); onNavigate('/itinerary/current'); }}>
            <img src={findPlace(route.stops[0]?.placeId)?.image} alt="" />
            <span><strong>{route.title}</strong><small>{route.stops.length}곳 · {route.duration}</small></span>
            <Icon name="chevron-right" />
          </button>
          <RouteDeleteButton routeId={route.id} title={route.title} />
        </article>
      )) : <EmptyScreen onNavigate={onNavigate} text="아직 저장한 일정이 없어요." />}
    </div>
  </div>;
}
