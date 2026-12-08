'use client';

import { nationFill, type MapNation } from '@/lib/map-nations';
import { formatVisitors, josa } from '@/lib/occupation';
import { HUB_LABEL, type NationDepth, type NationDepthStanding } from '@/lib/nation-depth';
import { FlagIcon } from './MapOccupation';
import { HintTip } from './HintTip';
import { Icon } from './Icon';
import './map-depth.css';

/**
 * The nation ranking reads depth (places per traveller), with the
 * crowd (raw visits) kept as a side number. "많이 온 나라가 아니라, 부산을 깊이
 * 다닌 나라가 이긴다." Demo figures.
 */

/** The one-line rule at the top of the standings panel. */
export function DepthRule() {
  return <p className="occ-depth-rule"><Icon name="info" size={11} /><span>방문자 수가 아니라 <b>1인당 다닌 곳</b>으로 순위를 매겨요</span></p>;
}

/** Your nation's depth, its crowd rank, and what it takes to climb. */
export function DepthMineLine({ standing }: { standing: NationDepthStanding }) {
  const { nation, ahead } = standing;
  return <div className="occ-depth-mine">
    <p><span>1인당 <b>{standing.label}곳</b></span><i aria-hidden="true">·</i><span>방문자 {standing.visitorRank}위 · 구석구석 {standing.rank}위</span></p>
    <p className="occ-depth-race"><Icon name="bolt" size={10} />{ahead
      ? <span>{standing.rank - 1}위 {ahead.nation.label}까지 1인당 <b>{standing.gapLabel}곳</b> · 숨은 명소 {standing.hiddenToPass.toLocaleString('ko-KR')}번이면 역전</span>
      : <span>{josa(nation.label, '이', '가')} 구석구석 1위 · 2위와 1인당 <b>{standing.leadLabel}곳</b> 차</span>}</p>
  </div>;
}

/** Podium (2nd, 1st crowned, 3rd) and the full list, by depth. */
export function DepthStandings({ ranking, mine }: { ranking: NationDepth[]; mine: MapNation }) {
  const top = ranking[0]?.depth || 1;
  // The rows whose crowd rank and depth rank differ most tell the story: yours and the leader's.
  const story = (row: NationDepth) => row.visitorRank !== row.rank && (row.nation.code === mine.code || row.rank === 1);
  return <>
    <div className="occ-podium" aria-hidden="true">{[1, 0, 2].map(rank => {
      const item = ranking[rank];
      if (!item) return null;
      return <div key={item.nation.code} className={`occ-podium-step is-${rank + 1}${item.nation.code === mine.code ? ' is-mine' : ''}`}>
        {rank === 0 && <span className="occ-podium-crown">👑</span>}
        <span className="occ-podium-flag" style={{ borderColor: nationFill(item.nation) }}><FlagIcon nation={item.nation} size={28} /></span>
        <span className="occ-podium-name">{item.nation.label}</span>
        <span className="occ-podium-held">1인당 {item.label}곳</span>
        <span className="occ-podium-block" style={{ background: nationFill(item.nation) }}>{rank + 1}</span>
      </div>;
    })}</div>
    <p className="occ-depth-cols" aria-hidden="true"><span>순위</span><span>1인당</span><span>방문</span></p>
    <ol className="occ-depth-list" aria-label="나라별 구석구석 순위. 1인당 다닌 곳, 누적 방문">{ranking.map(item => <li key={item.nation.code} className={`${item.nation.code === mine.code ? 'is-mine' : ''}${story(item) ? ' has-story' : ''}`}
      aria-label={`${item.rank}위 ${item.nation.label}, 1인당 ${item.label}곳, 누적 방문 ${item.visits.toLocaleString('ko-KR')}번, 방문자 ${item.visitorRank}위`}>
      <span className="rank">{item.rank}</span><span className="flag" aria-hidden="true"><FlagIcon nation={item.nation} size={16} /></span><span className="name">{item.nation.label}{item.nation.code === mine.code && <i className="occ-me">나</i>}</span>
      <span className="bar" aria-hidden="true"><i style={{ width: `${Math.max(6, Math.round(item.depth / top * 100))}%`, background: nationFill(item.nation) }} /></span>
      <span className="count">{item.label}곳</span>
      <span className="held">{formatVisitors(item.visits)}</span>
      {story(item) && <em className="occ-depth-story">방문자 {item.visitorRank}위 · 구석구석 {item.rank}위</em>}
    </li>)}</ol>
    <p className="occ-depth-note">땅(지도 색, 명소 1위, 코스 할인)은 그 자리 방문 수로 정해요. 숨은 명소는 순위에 더 크게 쳐요<HintTip text={`숨은 명소(${HUB_LABEL} 밖)는 1.5곳으로 쳐요.`} /></p>
  </>;
}
