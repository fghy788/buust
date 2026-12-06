import { DISTRICT_LABELS, DISTRICT_LINES, ISLAND, MAINLAND } from '@/lib/busan-geo';
import { DISTRICT_AREAS } from '@/lib/busan-district-areas';
import { territoryRunPath, territoryRuns } from '@/lib/busan-territory';
import { useId } from 'react';
import { districtLeader, occupationStandings } from '@/lib/occupation';
import { flagImage, nationForProfile, teamColor, type MapNation } from '@/lib/map-nations';
import { useBuust } from '@/lib/store';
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
const NAME_PX = 17, FLAG_W = 20, FLAG_H = 15;
/** The traveller's own nation code (yellow on the map, like the 3D map). */
const useMine = () => nationForProfile(useBuust().profile.nation).code;

/**
 * Small flat Busan map in the 3D map's KYRO look (round 5): each district in
 * the team colour of the nation with the most cumulative visitors there (demo
 * data), a bold band around each nation's whole territory, your own nation in
 * yellow, and the occupier's flag beside each district name.
 */
export function BusanTerritoryMap() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const mine = useMine();
  const areas = DISTRICT_AREAS.map(area => ({ area, leader: districtLeader(area.name) })).filter(item => item.leader);
  const nations = [...new Map(areas.map(item => [item.leader!.nation.code, item.leader!.nation])).values()]
    .sort((a, b) => Number(a.code === mine) - Number(b.code === mine));
  const shapes = (nation: MapNation) => areas.filter(item => item.leader!.nation.code === nation.code).flatMap(({ area }) => [
    <path key={`r-${area.name}`} d={territoryRunPath(territoryRuns().get(area.name) ?? [])} shapeRendering="crispEdges" />,
    <path key={`f-${area.name}`} d={ringPath(area.ring)} />,
  ]);
  return <svg className="ls-territory-map" viewBox="24 -4 552 536" role="img"
    aria-label={`구별 방문 1위 나라 지도: ${areas.map(item => `${item.area.name} ${item.leader!.nation.label}`).join(', ')}`}>
    <defs>
      <clipPath id={`land-${uid}`}>{land.map(path => <path key={path.slice(0, 24)} d={path} />)}</clipPath>
      {/* Band = the nation's shape minus the shape eroded by the band width. */}
      {[3.4, 5].map(radius => <filter key={radius} id={`band-${uid}-${radius * 10}`} x="-5%" y="-5%" width="110%" height="110%">
        <feMorphology in="SourceAlpha" operator="erode" radius={radius} result="inner" />
        <feComposite in="SourceGraphic" in2="inner" operator="out" />
      </filter>)}
    </defs>
    {land.map(path => <path key={path.slice(0, 24)} d={path} fill="#f4eff9" />)}
    <g clipPath={`url(#land-${uid})`}>
      {/* The warped districts do not reach the stylised coast everywhere: land they miss
          takes its nearest district (grid cells), and the exact polygons go on top. */}
      {nations.map(nation => <g key={`fill-${nation.code}`} fill={teamColor(nation, mine)} opacity={nation.code === mine ? .78 : .62}>{shapes(nation)}</g>)}
    </g>
    <g clipPath={`url(#land-${uid})`} fill="none" stroke="#fff" strokeOpacity=".45" strokeLinejoin="round" strokeLinecap="round">
      {DISTRICT_LINES.map((line, index) => <path key={index} d={linePath(line)} strokeWidth="1.6" />)}
    </g>
    <g clipPath={`url(#land-${uid})`}>
      {nations.map(nation => <g key={`band-${nation.code}`} fill={teamColor(nation, mine)} filter={`url(#band-${uid}-${nation.code === mine ? 50 : 34})`}>{shapes(nation)}</g>)}
    </g>
    {land.map(path => <path key={`o-${path.slice(0, 24)}`} d={path} fill="none" stroke="#d6c4e8" strokeWidth="2" />)}
    <g className="ls-territory-names">
      {DISTRICT_LABELS.filter(label => label.minZoom === 0).map(label => {
        const leader = districtLeader(label.name), href = leader && flagImage(leader.nation);
        // Korean names are close to one em per character.
        const text = label.name.length * NAME_PX * .92, total = text + (href ? FLAG_W + 4 : 0), left = label.x - total / 2;
        return <g key={label.name}>
          {href && <><rect x={left - 1.5} y={label.y - FLAG_H / 2 - 1.5} width={FLAG_W + 3} height={FLAG_H + 3} rx="3" fill="#fff" />
            <image href={href} x={left} y={label.y - FLAG_H / 2} width={FLAG_W} height={FLAG_H} preserveAspectRatio="xMidYMid slice" /></>}
          <text x={left + total - text / 2} y={label.y} textAnchor="middle" dominantBaseline="middle">{label.name}</text>
        </g>;
      })}
    </g>
  </svg>;
}

export function TerritoryLegend() {
  const mine = useMine();
  return <ul className="ls-territory-legend">{occupationStandings.map(item => <li key={item.nation.code} className={item.nation.code === mine ? 'is-mine' : undefined}>
    <i style={{ background: teamColor(item.nation, mine) }} aria-hidden="true" />
    <span className="flag" aria-hidden="true"><FlagIcon nation={item.nation} size={15} /></span><span className="name">{item.nation.label}</span>
    <strong>{item.districts ? `${item.districts}개 구` : '-'}</strong>
  </li>)}</ul>;
}
