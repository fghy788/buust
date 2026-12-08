'use client';

import { useBuust } from '@/lib/store';
import { travelDemoRoute } from '@/lib/travel-demo';
import { nationByCode } from '@/lib/map-nations';
import { RouteSnapshot } from './RouteSnapshot';
import { Icon } from './Icon';
import { FlagIcon } from './MapOccupation';
import { RouteCostSummary } from './RouteCostSummary';
import './travel-current-route.css';

/** Travel tab, top: the trip you are on now (or a sample to start from), ready to share. */
export function TravelCurrentRoute({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { ready, currentRoute, setCurrentRoute, saveRoute } = useBuust();

  if (!ready) return <section className="travel-current-loading glass" role="status"><span className="ai-orb" />내 루트를 불러오고 있어요.</section>;

  if (currentRoute) return <section className="travel-current glass" aria-labelledby="travel-current-heading">
    <div className="travel-current-heading"><div><span className="ex-tag">MY CURRENT ROUTE</span><h1 id="travel-current-heading">현재 내 루트</h1></div><span className="travel-current-count">{currentRoute.stops.length}곳 · {currentRoute.duration}</span></div>
    <button className="travel-current-map has-snapshot" onClick={() => onNavigate('/itinerary/current')} aria-label="현재 내 루트 상세 보기"><RouteSnapshot route={currentRoute} size="hero" /></button>
    <div className="travel-current-info"><h2>{currentRoute.title}</h2><p>{currentRoute.stops.map(stop => stop.name).join(' → ')}</p></div>
    <RouteCostSummary route={currentRoute} inset />
    <div className="travel-current-actions"><button className="btn btn-primary" onClick={() => onNavigate('/itinerary/current')}><Icon name="edit" size={16} />이어서 코스 짜기</button><button className="btn glass" aria-label="현재 내 루트 SNS에 공유하기" onClick={() => {const id = saveRoute(currentRoute); if (id) onNavigate(`/share/${id}`);}}><Icon name="share" size={16} />SNS 공유</button></div>
  </section>;

  const demo = travelDemoRoute;
  const japan = nationByCode('JP');
  if (!demo) return null;
  return <section className="travel-current travel-demo glass" aria-labelledby="travel-demo-heading">
    <div className="travel-current-heading"><div><span className="ex-tag">SAMPLE ROUTE</span><h1 id="travel-demo-heading">{demo.title}</h1></div><span className="travel-current-count">{demo.stops.length}곳 · {demo.duration}</span></div>
    <button className="travel-current-map has-snapshot" onClick={() => { setCurrentRoute(demo); onNavigate('/itinerary/current'); }} aria-label={`${demo.title}으로 시작하기`}><RouteSnapshot route={demo} size="hero" /></button>
    <div className="travel-current-info"><p className="travel-demo-by"><img src={demo.avatar} alt="" />Yuki{japan && <FlagIcon nation={japan} size={14} />}<span>{demo.subtitle}</span><span className="travel-demo-badge">데모</span></p><p>{demo.stops.map(stop => stop.name).join(' → ')}</p></div>
    <div className="travel-current-actions"><button className="btn btn-primary" onClick={() => { setCurrentRoute(demo); onNavigate('/itinerary/current'); }}><Icon name="travel" size={16} />이 일정으로 시작</button><button className="btn glass" onClick={() => onNavigate('/courses')}><Icon name="courses" size={16} />코스 고르기</button></div>
  </section>;
}
