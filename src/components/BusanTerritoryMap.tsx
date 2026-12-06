import { DISTRICT_LABELS, DISTRICT_LINES, ISLAND, MAINLAND } from '@/lib/busan-geo';
import { DISTRICT_AREAS } from '@/lib/busan-district-areas';
import { territoryRunPath, territoryRuns } from '@/lib/busan-territory';
import { districtLeader, occupationStandings } from '@/lib/occupation';
import type { MapNation } from '@/lib/map-nations';

const ringPath = (flat: number[]) => {
  let path = `M${flat[0]} ${flat[1]}`;
  for (let i = 2; i < flat.length; i += 2) path += `L${flat[i]} ${flat[i + 1]}`;
  return `${path}Z`;
};
const linePath = (flat: number[]) => {
  let path = `M${flat[0]} ${flat[1]}`;
  for (let i = 2; i < flat.length; i += 2) path += `L${flat[i]} ${flat[i + 1]}`;
  return path;
};
const land = [MAINLAND, ISLAND].map(ring => ringPath(ring.flatMap(point => [point[0], point[1]])));
// Same pastel palette as the 3D map's territory layer.
const fillOf = (nation: MapNation) => nation.softAccent ? `url(#territory-${nation.code})` : nation.soft;

/**
 * Small flat Busan map: each district takes the colour of the nation with the
 * most cumulative visitors there (demo data). Same polygons as the 3D map.
 */
export function BusanTerritoryMap() {
  const areas = DISTRICT_AREAS.map(area => ({ area, leader: districtLeader(area.name) })).filter(item => item.leader);
  const split = [...new Map(areas.filter(item => item.leader!.nation.softAccent).map(item => [item.leader!.nation.code, item.leader!.nation])).values()];
  return <svg className="ls-territory-map" viewBox="24 -4 552 536" role="img"
    aria-label={`구별 방문 1위 나라 지도: ${areas.map(item => `${item.area.name} ${item.leader!.nation.label}`).join(', ')}`}>
    <defs>
      <clipPath id="territory-land">{land.map(path => <path key={path.slice(0, 24)} d={path} />)}</clipPath>
      {/* Two-colour flags as fine diagonal stripes, so one district never reads as two. */}
      {split.map(nation => <pattern key={nation.code} id={`territory-${nation.code}`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="9" height="9" fill={nation.soft} /><rect width="4.5" height="9" fill={nation.softAccent} />
      </pattern>)}
    </defs>
    {land.map(path => <path key={path.slice(0, 24)} d={path} fill="#efe8f7" />)}
    <g clipPath="url(#territory-land)">
      {/* The warped districts do not reach the stylised coast everywhere: land they miss
          takes its nearest district (grid cells), and the exact polygons go on top. */}
      <g shapeRendering="crispEdges">{areas.map(({ area, leader }) => <path key={`r-${area.name}`} d={territoryRunPath(territoryRuns().get(area.name) ?? [])} fill={fillOf(leader!.nation)} />)}</g>
      {areas.map(({ area, leader }) => <path key={`f-${area.name}`} d={ringPath(area.ring)} fill={fillOf(leader!.nation)} />)}
    </g>
    <g clipPath="url(#territory-land)" fill="none" stroke="#fff" strokeLinejoin="round" strokeLinecap="round">
      {DISTRICT_LINES.map((line, index) => <path key={index} d={linePath(line)} strokeWidth="2.6" />)}
    </g>
    {land.map(path => <path key={`o-${path.slice(0, 24)}`} d={path} fill="none" stroke="#d6c4e8" strokeWidth="2" />)}
    <g className="ls-territory-names">
      {DISTRICT_LABELS.filter(label => label.minZoom === 0).map(label =>
        <text key={label.name} x={label.x} y={label.y} textAnchor="middle" dominantBaseline="middle">{label.name}</text>)}
    </g>
  </svg>;
}

export function TerritoryLegend() {
  return <ul className="ls-territory-legend">{occupationStandings.map(item => <li key={item.nation.code}>
    <i style={{ background: item.nation.softAccent ? `repeating-linear-gradient(135deg,${item.nation.soft} 0 3px,${item.nation.softAccent} 3px 6px)` : item.nation.soft }} aria-hidden="true" />
    <span className="flag" aria-hidden="true">{item.nation.flag}</span><span className="name">{item.nation.label}</span>
    <strong>{item.districts ? `${item.districts}개 구` : '-'}</strong>
  </li>)}</ul>;
}
