'use client';

import { catalogLandmarkArt } from '@/lib/landmark-art';
import { mapPlaceHref } from '@/lib/map-deep-link';
import { depthLabel, isHiddenPlace, signedPlaces } from '@/lib/nation-depth';
import { useBuust } from '@/lib/store';
import { useNationDepth } from '@/lib/use-nation-depth';
import { FlagIcon } from './MapOccupation';
import { HintTip } from './HintTip';
import { Icon } from './Icon';
import './my-busan-conquest.css';

/**
 * My tab: the places you have checked in to as stamps, your depth
 * against your nation's average, and your nation's depth rank. Demo figures.
 */
export function MyBusanConquest({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { ready } = useBuust();
  const { mine, places, ranking, standing, personal } = useNationDepth();
  // Until the saved state loads (and ?nation= is read) the card keeps its place empty.
  if (!ready) return <section className="mbc glass" aria-busy="true" aria-label="내 부산 정복" />;
  const first = ranking[0];
  const vsAverage = signedPlaces(personal.score - Number(standing.label));
  return <section className="mbc glass" aria-label="내 부산 정복">
    <div className="mbc-top"><span><Icon name="map" size={16} />내 부산 정복</span><span className="ex-demo-badge">DEMO</span></div>
    <div className="mbc-count">
      <strong>{personal.places}<small>곳</small></strong>
      <span><b>방문 인증한 곳</b>{personal.places > 0 && <em>숨은 명소 {personal.hidden}곳 포함<HintTip text={`숨은 명소는 1.5곳으로 쳐서 모두 ${depthLabel(personal.score)}곳으로 계산해요.`} /></em>}</span>
    </div>
    {places.length > 0
      ? <ul className="mbc-stamps" aria-label="방문 스탬프">{places.map(place => <li key={place.id}>
        <button onClick={() => onNavigate(mapPlaceHref(place.id))} aria-label={`${place.name} 스탬프. 지도에서 보기`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className="mbc-stamp"><img src={catalogLandmarkArt(place.id) ?? place.image} alt="" />{isHiddenPlace(place) && <i title="숨은 명소는 1.5곳으로 쳐요">숨은</i>}</span>
          <span className="mbc-stamp-name">{place.name}</span>
        </button>
      </li>)}</ul>
      : <p className="mbc-empty">지도에서 명소를 누르고 「여기 왔어요」를 누르면 스탬프가 생겨요.</p>}
    <p className="mbc-stamp-note">양도 불가 스탬프 NFT · 데모</p>
    <div className="mbc-compare">
      <p><FlagIcon nation={mine} size={15} /><span>{mine.label} 평균 {standing.label}곳보다 <b>{vsAverage}곳</b></span></p>
      <p><Icon name="bolt" size={13} />{standing.rank > 1 && first
        ? <span>{mine.label} 구석구석 순위 <b>{standing.rank}위</b> · 1위 {first.nation.label}까지 1인당 {depthLabel(Number(first.label) - Number(standing.label))}곳</span>
        : <span>{mine.label} 구석구석 순위 <b>1위</b> · 2위와 1인당 {standing.leadLabel}곳 차</span>}</p>
      <small className="mbc-rule">구석구석 순위는 한 사람이 평균 몇 곳을 다녔는지로 매겨요</small>
    </div>
    <button className="btn btn-primary mbc-go" onClick={() => onNavigate('/')}><Icon name="pin" size={15} />지도에서 더 다니기</button>
  </section>;
}
