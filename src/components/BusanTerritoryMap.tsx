import { DISTRICT_LABELS, DISTRICT_LINES, ISLAND, MAINLAND } from '@/lib/busan-geo';
import { DISTRICT_AREAS } from '@/lib/busan-district-areas';
import { territoryRunPath, territoryRuns } from '@/lib/busan-territory';
import { useId } from 'react';
import { districtLeader, occupationStandings } from '@/lib/occupation';
import { flagImage, type MapNation } from '@/lib/map-nations';
import { FlagIcon } from './MapOccupation';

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

/** Flag box for a district: 4:3, centred on the district's name, covering the whole district. */
function flagBox(name: string, ring: number[]) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [y, x0, x1] of territoryRuns().get(name) ?? []) { minX = Math.min(minX, x0); maxX = Math.max(maxX, x1); minY = Math.min(minY, y); maxY = Math.max(maxY, y + 1); }
  for (let i = 0; i < ring.length; i += 2) { minX = Math.min(minX, ring[i]); maxX = Math.max(maxX, ring[i]); minY = Math.min(minY, ring[i + 1]); maxY = Math.max(maxY, ring[i + 1]); }
  const anchor = DISTRICT_LABELS.find(label => label.name === name);
  const cx = anchor?.x ?? (minX + maxX) / 2, cy = anchor?.y ?? (minY + maxY) / 2;
  const width = Math.max(2 * Math.max(cx - minX, maxX - cx), 2 * Math.max(cy - minY, maxY - cy) * 4 / 3);
  return { x: cx - width / 2, y: cy - width * 3 / 8, width, height: width * 3 / 4 };
}

/**
 * Small flat Busan map: each district takes the colour of the nation with the
 * most cumulative visitors there (demo data). Same polygons as the 3D map.
 */
export function BusanTerritoryMap() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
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
      {/* Round 4: the leading nation's flag over each district, like the 3D map. */}
      {areas.map(({ area, leader }, index) => {
        const href = flagImage(leader!.nation);
        if (!href) return null;
        const id = `flag-${uid}-${index}`;
        return <g key={`flag-${area.name}`}>
          <clipPath id={id}><path d={territoryRunPath(territoryRuns().get(area.name) ?? [])} /><path d={ringPath(area.ring)} /></clipPath>
          <image href={href} {...flagBox(area.name, area.ring)} preserveAspectRatio="xMidYMid slice" opacity=".8" clipPath={`url(#${id})`} />
        </g>;
      })}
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
    <span className="flag" aria-hidden="true"><FlagIcon nation={item.nation} size={15} /></span><span className="name">{item.nation.label}</span>
    <strong>{item.districts ? `${item.districts}개 구` : '-'}</strong>
  </li>)}</ul>;
}
