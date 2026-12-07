'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { selectMapPlaces } from '@/lib/map-places';
import { getMapNation, nationFill, nationForProfile } from '@/lib/map-nations';
import { battlegrounds, formatVisitors, getOccupation, josa, nationPerks, nationSummary, occupationStandings, totalVisitors, withCheckin } from '@/lib/occupation';
import { createBusanScene, type BusanScene, type MapHover, type MapLabel } from '@/lib/busan-scene';
import { coursesWonBy, nextCourseFor } from '@/lib/course-standing';
import { useBuust } from '@/lib/store';
import type { Place } from '@/lib/types';
import { FlatBusanMap, type BusanMapProps } from './BusanMap';
import { MapPlacesList } from './MapPlacesList';
import { Icon } from './Icon';
import { FlagIcon, OccupationWhy, TerritoryTicker } from './MapOccupation';
import './orbit-busan-map.css';

export default function OrbitBusanMap({ selected, onSelect, filter = '추천', query = '', small = false, route = null, routeColor, onCourse }: BusanMapProps) {
  const host = useRef<HTMLDivElement>(null);
  const compass = useRef<HTMLSpanElement>(null);
  const scene = useRef<BusanScene | null>(null);
  const labelElements = useRef(new Map<string, HTMLButtonElement>());
  const onSelectRef = useRef(onSelect);
  const onCourseRef = useRef(onCourse);
  const [unavailable, setUnavailable] = useState(false);
  const [ready, setReady] = useState(false);
  const [help, setHelp] = useState(false);
  const [standings, setStandings] = useState(false);
  const [labels, setLabels] = useState<MapLabel[]>([]);
  const [list, setList] = useState<Place[] | null>(null);
  const [hover, setHover] = useState<MapHover | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const hoverCard = useRef<HTMLDivElement>(null);
  const { profile, checkins } = useBuust();
  const mine = nationForProfile(profile.nation);
  const myStanding = nationSummary(mine);
  const perks = useMemo(() => nationPerks(mine), [mine]);
  // Round 14: the courses your nation is winning (their discount), and the next one to take.
  const won = useMemo(() => coursesWonBy(mine.code), [mine.code]);
  const nextCourse = useMemo(() => nextCourseFor(mine.code), [mine.code]);
  // Round 15: 전체 (every district in its first nation's colour, like the shop map) by default;
  // 우리 점령지 paints only yours, and pressing the chosen one again leaves the bare wireframe.
  const [floor, setFloor] = useState<'none' | 'mine' | 'all'>(() => {
    const value = new URLSearchParams(window.location.search).get('floor') ?? '';
    return !value || /^(soft|kyro|web-all|wire-all)$/.test(value) ? 'all' : /^(mine|web|wire-mine)$/.test(value) ? 'mine' : 'none';
  });
  const chooseFloor = (pick: 'mine' | 'all') => {
    const next = floor === pick ? 'none' : pick;
    setFloor(next);
    scene.current?.setFloor(next === 'all' ? 'soft' : next);
  };
  const closeList = useCallback(() => setList(null), []);
  const shown = useMemo(() => selectMapPlaces(query, filter), [filter, query]);

  useEffect(() => { onSelectRef.current = onSelect; onCourseRef.current = onCourse; }, [onSelect, onCourse]);
  useEffect(() => {
    if (!host.current || unavailable) return;
    let active = true;
    try {
      const viewer = createBusanScene(host.current, compass.current, () => setUnavailable(true), {
        onLabels: next => { if (active) { setLabels(next); setReady(true); } },
        onSelect: place => onSelectRef.current?.(place),
        onCourse: id => onCourseRef.current?.(id),
        onCluster: places => setList(places),
        onHover: next => { if (active) setHover(next); },
      }, { mine: mine.code });
      scene.current = viewer;
      viewer.setPlaces(shown, { searching: Boolean(query.trim()), selectedId: selected });
      return () => { active = false; viewer.dispose(); scene.current = null; };
    } catch {
      queueMicrotask(() => { if (active) setUnavailable(true); });
      return () => { active = false; };
    }
    // The renderer belongs to the map's lifetime; searches update its instance data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unavailable]);
  useEffect(() => {
    scene.current?.setPlaces(shown, { searching: Boolean(query.trim()), selectedId: selected });
  }, [shown, query, selected]);
  // Round 11: the route chosen on the place card, drawn stop to stop.
  useEffect(() => {
    // Frame it in the band of map left above the place card.
    const box = host.current?.getBoundingClientRect();
    const card = frame.current?.parentElement?.querySelector('.map-place-preview')?.getBoundingClientRect();
    const clear = frame.current?.querySelector('.orbit-floor-toggle')?.getBoundingClientRect();
    const share = (y: number) => box && box.height ? (y - box.top) / box.height : 0;
    scene.current?.setRoute(route, { from: clear ? share(clear.bottom + 10) : 0, to: card ? share(card.top - 8) : 1, color: routeColor });
  }, [route, routeColor, ready]);
  // Your own nation's territory gets a pink rim (yellow on ?floor=kyro).
  useEffect(() => { scene.current?.setMine(mine.code); }, [mine.code]);
  useLayoutEffect(() => {
    scene.current?.setLabelElements(new Map(labelElements.current));
  }, [labels]);

  // Hover card: above the artwork, else below it, else beside it, always inside the map.
  useLayoutEffect(() => {
    const card = hoverCard.current, box = frame.current;
    if (!card || !box || !hover) return;
    const w = card.offsetWidth, h = card.offsetHeight, W = box.clientWidth, H = box.clientHeight, gap = 8, pad = 8;
    const clampX = (x: number) => Math.min(Math.max(x, pad), W - w - pad);
    let left = clampX(hover.x - w / 2), top: number;
    if (hover.y - gap - h >= pad) top = hover.y - gap - h;
    else if (hover.bottom + gap + h <= H - pad) top = hover.bottom + gap;
    else {
      top = Math.min(Math.max((hover.y + hover.bottom - h) / 2, pad), H - h - pad);
      left = clampX(hover.x > W / 2 ? hover.x - hover.width / 2 - gap - w : hover.x + hover.width / 2 + gap);
    }
    card.style.left = `${left}px`; card.style.top = `${top}px`; card.style.visibility = 'visible';
  }, [hover, selected]);

  if (unavailable) return <div className="orbit-fallback">
    <FlatBusanMap selected={selected} onSelect={onSelect} filter={filter} query={query} small={small} />
    <span className="map-fallback-note">이 기기에서는 기본 지도로 보여드려요.</span>
  </div>;

  return <div ref={frame} className={`busan-map orbit-map${small ? ' is-small' : ''}`} data-ready={ready}>
    <div ref={host} className="orbit-stage" tabIndex={0} role="region" aria-label="부산 3D 관광 지도. 드래그로 회전, 두 손가락 또는 스크롤로 확대. 방향키로 회전, 더하기 빼기로 확대, Home 키로 초기화.">
      <div className="orbit-labels">
        {labels.map(label => {
          // Pins already show the flag on the map; only landmark labels carry it.
          // Round 14: only once zoomed in; the overview shows nations on the course tags.
          const nation = label.place && label.kind === 'landmark' && label.detail ? getMapNation(label.place) : null;
          // The occupier's discount: pink when it is your nation's, so you can use it.
          const perk = nation && label.place ? getOccupation(label.place).discount : 0;
          return <button
          key={label.id}
          ref={element => { if (element) labelElements.current.set(label.id, element); else labelElements.current.delete(label.id); }}
          className={`orbit-label-button is-${label.kind}${label.place ? '' : ' is-cluster'}${selected && selected === label.place?.id ? ' is-selected' : ''}`}
          style={{ width: label.width, height: label.height, transform: `translate3d(${label.x}px,${label.y}px,0) translate(-50%,0)` }}
          data-marker-id={label.id}
          data-place-id={label.place?.id}
          data-cluster-id={label.place ? undefined : label.id}
          aria-label={label.place ? `${label.place.name} 정보 보기${nation ? `, ${nation.label} 여행자 ${perk}% 할인` : ''}` : `모여 있는 관광지 ${label.count}곳 확대`}
          onClick={event => { if (event.detail === 0) scene.current?.activate(label.id); }}
        >{label.place ? <>{nation && <span className="orbit-label-flag" role="img" aria-label={`${nation.label} 방문자 1위 · 데모`} data-country-flag={nation.flag}><FlagIcon nation={nation} size={16} /></span>}<span className="orbit-label-name">{label.place.name}</span>{nation && <span className={`orbit-label-perk${nation.code === mine.code ? ' is-mine' : ''}`} aria-hidden="true">{perk}%</span>}</> : <>{label.count}곳 <Icon name="plus" size={11} /></>}</button>;
        })}
      </div>
    </div>
    <div className="orbit-view-label"><span />BUSAN EXPLORE</div>
    {!small && <div className={`orbit-floor-toggle glass${floor === 'none' ? ' is-bare' : ''}`} role="group" aria-label="지도에 칠할 땅. 고른 버튼을 다시 누르면 그물 지도만 남아요">
      <button aria-pressed={floor === 'mine'} onClick={() => chooseFloor('mine')}><i aria-hidden="true" />우리 점령지</button>
      <button aria-pressed={floor === 'all'} onClick={() => chooseFloor('all')}>전체</button>
    </div>}
    <button className="orbit-place-list glass" aria-label={`관광지 ${shown.length}곳 목록 보기`} onClick={() => { setHelp(false); setStandings(false); setList(shown); }}><Icon name="pin" size={12} />{shown.length}곳 <span>목록</span></button>
    <button className="orbit-occupation glass" aria-expanded={standings}
      aria-label={small ? `부산 누적 방문 ${formatVisitors(totalVisitors)}명. 1위부터 ${occupationStandings.slice(0, 3).map(item => `${item.nation.label} ${formatVisitors(item.visitors)}명`).join(', ')}. 나라별 현황 보기` : `내 나라 ${mine.label} ${myStanding.rank}위, ${won[0] ? `${won[0].course.title} ${won[0].leader.discount}% 할인 중` : `1위 명소 ${perks.held}곳에서 최대 ${perks.maxDiscount}% 할인`}. 나라별 현황 보기`}
      onClick={() => { setHelp(false); setStandings(!standings); }}>
      {/* Round 14: your nation (from your profile) and its rank, then where it is on sale right now:
          its best course, or (no course won, e.g. Korea) its best landmark discount. */}
      {!small && <span className="orbit-occupation-row is-mine"><FlagIcon nation={mine} size={15} /><span className="orbit-occupation-me"><small>내 나라</small> {mine.label} <b>{myStanding.rank}위</b></span></span>}
      {!small && <span className="orbit-occupation-perk is-chip"><Icon name="ticket" size={11} />{won[0]
        ? <><b>{won[0].course.title}</b> {won[0].leader.discount}% 할인 중{won.length > 1 && <i>+{won.length - 1}</i>}</>
        : <>명소 {perks.held}곳 최대 <b>{perks.maxDiscount}%</b> 할인 중</>}</span>}
      {small && <span className="orbit-occupation-row">
        <span className="orbit-occupation-title">누적 방문</span>
        <strong className="orbit-occupation-total">{formatVisitors(totalVisitors)}명</strong>
        {/* Round flag chips ringed in each nation's map colour: the map's legend. */}
        <span className="orbit-occupation-flags" aria-hidden="true">{occupationStandings.slice(0, 3).map(item => <span key={item.nation.code} className="orbit-occupation-chip" style={{ borderColor: nationFill(item.nation) }}><FlagIcon nation={item.nation} size={18} /></span>)}</span>
      </span>}
      {small && <span className="orbit-occupation-share" aria-hidden="true">{occupationStandings.map(item => <i key={item.nation.code} style={{ flexGrow: item.visitors, background: nationFill(item.nation) }} />)}</span>}
    </button>
    {standings && <div className="orbit-occupation-panel glass" role="dialog" aria-label="나라별 누적 방문 현황">
      <div className="orbit-occupation-head"><strong>나라별 누적 방문 <span>{formatVisitors(totalVisitors)}명</span></strong><button aria-label="방문 현황 닫기" onClick={() => setStandings(false)}><Icon name="close" size={13} /></button></div>
      {/* Round 14: your nation first: the courses it has won (tap to open), and the next one. */}
      <section className="occ-mine" aria-label={`내 나라 ${mine.label}`}>
        <p className="occ-mine-head"><FlagIcon nation={mine} size={18} /><span>내 나라 <b>{mine.label}</b></span><em>{myStanding.rank}위</em></p>
        {won.length > 0 && <ul className="occ-mine-courses">{won.map(item => <li key={item.course.id}>
          <button onClick={() => { setStandings(false); onCourse?.(item.course.id); }} aria-label={`${item.course.title} ${item.leader.discount}% 할인 중. 코스 보기`}>
            <span className="occ-course-badge" style={{ background: item.course.color }}>{item.course.letter}</span>{item.course.title}<b>{item.leader.discount}% 할인 중</b>
          </button>
        </li>)}</ul>}
        {!won.length && <p className="occ-mine-none">외국인 여행자 코스 경쟁에는 참여하지 않아요. 명소 할인을 받아요.</p>}
        {nextCourse && <button className="occ-mine-next" onClick={() => { setStandings(false); onCourse?.(nextCourse.standing.course.id); }}>
          <Icon name="bolt" size={11} />다음 목표 <b>{nextCourse.standing.course.title}</b> {formatVisitors(nextCourse.row.behind)}명 차
        </button>}
      </section>
      {/* What first place is worth, and the closest landmark to take next. */}
      <p className="orbit-occupation-perk is-panel"><Icon name="ticket" size={11} />명소 1위 혜택<b>{perks.held}곳에서 최대 {perks.maxDiscount}% 할인</b></p>
      {perks.next && <p className="orbit-occupation-next is-panel"><Icon name="bolt" size={11} />다음 목표<b>{perks.next.place.name}</b>{perks.next.standing.margin.toLocaleString('ko-KR')}명 차 · 뺏으면 {perks.next.occupation.discount}%</p>}
      {/* KYRO's battle podium: 2nd, 1st (crowned), 3rd, each with its territory. */}
      <div className="occ-podium" aria-hidden="true">{[1, 0, 2].map(rank => {
        const item = occupationStandings[rank];
        if (!item) return null;
        return <div key={item.nation.code} className={`occ-podium-step is-${rank + 1}${item.nation.code === mine.code ? ' is-mine' : ''}`}>
          {rank === 0 && <span className="occ-podium-crown">👑</span>}
          <span className="occ-podium-flag" style={{ borderColor: nationFill(item.nation) }}><FlagIcon nation={item.nation} size={28} /></span>
          <span className="occ-podium-name">{item.nation.label}</span>
          <span className="occ-podium-held">{item.districts}개 구</span>
          <span className="occ-podium-block" style={{ background: nationFill(item.nation) }}>{rank + 1}</span>
        </div>;
      })}</div>
      <ol>{occupationStandings.map((item, index) => <li key={item.nation.code} className={item.nation.code === mine.code ? 'is-mine' : undefined}>
        <span className="rank">{index + 1}</span><span className="flag" aria-hidden="true"><FlagIcon nation={item.nation} size={16} /></span><span className="name">{item.nation.label}{item.nation.code === mine.code && <i className="occ-me">나</i>}</span>
        <span className="bar" aria-hidden="true"><i style={{ width: `${Math.max(6, Math.round(item.visitors / occupationStandings[0].visitors * 100))}%`, background: nationFill(item.nation) }} /></span>
        <span className="count">{formatVisitors(item.visitors)}</span>
        <span className="held" title="1위인 구">{item.districts ? `${item.districts}개 구` : '-'}</span>
      </li>)}</ol>
      <h3><Icon name="bolt" size={12} />격전지</h3>
      <ul className="occ-battles">{battlegrounds.slice(0, 3).map(({ place, occupation }) => <li key={place.id}>
        <span className="place">{place.name}</span>
        <span className="vs"><FlagIcon nation={occupation.nation} size={13} /> vs <FlagIcon nation={occupation.challenger.nation} size={13} /><b>{occupation.gap.toLocaleString('ko-KR')}명</b> 차</span>
      </li>)}</ul>
      <p>방문하고 이용권 NFT를 쓸 때마다 그 나라 방문 기록이 쌓여요. 코스를 가장 많이 다닌 나라는 코스 전체에서 코스 시너지 할인을 받아요. 정류장과 주변 명소를 많이 점령할수록 할인이 커져요. 확대하면 명소마다 1위 나라가 보이고, 작은 골목은 작은 나라가 차지하기도 해요. 처음 지도는 구마다 방문 1위 나라 색이에요. 「우리 점령지」를 누르면 우리 땅만 칠해지고, 고른 버튼을 다시 누르면 그물 지도만 남아요.</p>
      <small>데모 수치예요.</small>
    </div>}
    <button className="orbit-compass glass" onClick={() => scene.current?.reset()} aria-label="지도를 북쪽 기준으로 초기화"><span ref={compass}>N<span>↑</span></span></button>
    <div className="orbit-rotate glass"><button aria-label="지도 왼쪽으로 회전" onClick={() => scene.current?.rotate(1)}>↶</button><button aria-label="지도 오른쪽으로 회전" onClick={() => scene.current?.rotate(-1)}>↷</button></div>
    <div className="orbit-zoom glass"><button aria-label="지도 확대" onClick={() => scene.current?.zoom(1)}><Icon name="plus" size={18} /></button><button aria-label="지도 축소" onClick={() => scene.current?.zoom(-1)}><Icon name="minus" size={18} /></button><button aria-label="지도 위치 초기화" onClick={() => scene.current?.reset()}><Icon name="locate" size={17} /></button></div>
    <div className="orbit-caption"><span>궁금한 곳을 누르고, 가까이 둘러보세요</span><button aria-label="지도 조작 안내" aria-expanded={help} onClick={() => { setStandings(false); setHelp(!help); }}><Icon name="info" size={14} /></button></div>
    {help && <div className="orbit-help glass" role="status"><strong>부산을 원하는 각도로</strong><p>한 손가락 드래그로 회전<br />두 손가락으로 확대·축소·이동</p><p>숫자를 누르면 주변 명소가 펼쳐져요.<br />관광지를 누르면 지도에서 바로 확인해요.</p><p>마우스 휠로 확대 · 오른쪽 드래그로 이동<br />방향키로 회전 · + / − 확대 · Home 초기화</p><p className="orbit-demo-note">코스 이름표의 국기는 그 코스를 가장 많이 다닌 나라, 옆의 %는 그 나라 여행자가 받는 코스 시너지 할인이에요. 분홍이면 내 나라예요. 확대하면 명소 이름표에도 1위 나라와 할인이 보여요. 지도의 색은 구마다 방문 1위 나라예요. 오른쪽 위 「우리 점령지」를 누르면 우리 땅만 보이고, 고른 버튼을 다시 누르면 그물 지도만 남아요. (데모)</p></div>}
    {!ready && <p className="orbit-loading" role="status">부산 지도를 불러오고 있어요.</p>}
    {ready && !shown.length && <p className="map-empty glass">찾는 장소가 없어요.<br />다른 이름으로 검색해보세요.</p>}
    <small className="orbit-disclaimer">관광지 탐색용 3D 모형 · 실제 지형·축척과 다릅니다</small>
    {!small && <TerritoryTicker />}
    {hover && !small && !selected && (() => {
      const occupation = withCheckin(getOccupation(hover.place), mine, checkins.includes(hover.place.id) ? 1 : 0);
      return <div ref={hoverCard} key={hover.place.id} className="occ-hover" role="tooltip" aria-label={`${hover.place.name}: ${josa(occupation.nation.label, '이', '가')} 1위`}>
        <OccupationWhy name={hover.place.name} occupation={occupation} mine={mine} />
      </div>;
    })()}
    {list && <MapPlacesList places={list} onClose={closeList} onSelect={place => { setList(null); onSelect?.(place); }} />}
  </div>;
}
