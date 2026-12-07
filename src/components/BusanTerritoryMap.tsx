import { DISTRICT_LABELS, DISTRICT_LINES, ISLAND, MAINLAND } from '@/lib/busan-geo';
import { DISTRICT_AREAS } from '@/lib/busan-district-areas';
import { territoryRunPath, territoryRuns } from '@/lib/busan-territory';
import { useId } from 'react';
import { districtLeader, occupationStandings } from '@/lib/occupation';
import { flagImage, nationFill, nationForProfile, type MapNation } from '@/lib/map-nations';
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
const NAME_PX = 17, BADGE = 21, RING = 2;
/** Round flag crop alignment; the US canton stays in view. */
const FLAG_FOCUS: Record<string, string> = { US: 'xMinYMid' };
/** The traveller's own nation code (pink rim on the map, like the 3D map). */
// Round 16: wait for the store so ?nation= (read from the URL) does not break hydration.
const useMine = () => { const store = useBuust(); return store.ready ? nationForProfile(store.profile.nation).code : ''; };

/**
 * Small flat Busan map in the 3D map's pastel look (round 6): each district in
 * the pastel of the nation with the most cumulative visitors there (demo data),
 * one white line where two nations meet, your own nation rimmed with a pink line,
 * and the occupier's flag as a round badge beside each district name.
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
      {/* Band = the nation's shape minus the shape eroded by the band width, in white. */}
      <filter id={`band-${uid}`} x="-5%" y="-5%" width="110%" height="110%">
        <feMorphology in="SourceAlpha" operator="erode" radius="1.4" result="inner" />
        <feComposite in="SourceAlpha" in2="inner" operator="out" result="band" />
        <feFlood floodColor="#fff" />
        <feComposite in2="band" operator="in" />
      </filter>
      {/* Your nation: a wider white rim with a crisp pink line along its edge. */}
      <filter id={`band-${uid}-mine`} x="-5%" y="-5%" width="110%" height="110%">
        <feMorphology in="SourceAlpha" operator="erode" radius="2.8" result="inner" />
        <feComposite in="SourceAlpha" in2="inner" operator="out" result="band" />
        <feFlood floodColor="#fff" />
        <feComposite in2="band" operator="in" result="white" />
        <feMorphology in="SourceAlpha" operator="erode" radius="1.3" result="inner2" />
        <feComposite in="SourceAlpha" in2="inner2" operator="out" result="band2" />
        <feFlood floodColor="#e26aba" />
        <feComposite in2="band2" operator="in" result="pink" />
        <feMerge><feMergeNode in="white" /><feMergeNode in="pink" /></feMerge>
      </filter>
      {DISTRICT_LABELS.map((label, index) => <clipPath key={label.name} id={`badge-${uid}-${index}`}><circle cx={label.x} cy={label.y} r={BADGE / 2 - RING} /></clipPath>)}
    </defs>
    {land.map(path => <path key={path.slice(0, 24)} d={path} fill="#f4eff9" />)}
    <g clipPath={`url(#land-${uid})`}>
      {/* The warped districts do not reach the stylised coast everywhere: land they miss
          takes its nearest district (grid cells), and the exact polygons go on top. */}
      {nations.map(nation => <g key={`fill-${nation.code}`} fill={nationFill(nation)} opacity=".92">{shapes(nation)}</g>)}
    </g>
    <g clipPath={`url(#land-${uid})`} fill="none" stroke="#fff" strokeOpacity=".34" strokeLinejoin="round" strokeLinecap="round">
      {DISTRICT_LINES.map((line, index) => <path key={index} d={linePath(line)} strokeWidth="1" />)}
    </g>
    <g clipPath={`url(#land-${uid})`}>
      {nations.map(nation => <g key={`band-${nation.code}`} fill="#fff" opacity={nation.code === mine ? 1 : .9} filter={`url(#band-${uid}${nation.code === mine ? '-mine' : ''})`}>{shapes(nation)}</g>)}
    </g>
    {land.map(path => <path key={`o-${path.slice(0, 24)}`} d={path} fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.6" />)}
    <g className="ls-territory-names">
      {DISTRICT_LABELS.map((label, index) => ({ label, index })).filter(({ label }) => label.minZoom === 0).map(({ label, index }) => {
        const leader = districtLeader(label.name), href = leader && flagImage(leader.nation);
        // Korean names are close to one em per character.
        const text = label.name.length * NAME_PX * .92, total = text + (href ? BADGE + 4 : 0), left = label.x - total / 2;
        const cx = left + BADGE / 2;
        return <g key={label.name}>
          {href && <g transform={`translate(${cx - label.x} 0)`}>
            <circle cx={label.x} cy={label.y} r={BADGE / 2} fill="#fff" className="ls-territory-badge" />
            <image href={href} x={label.x - (BADGE / 2 - RING)} y={label.y - (BADGE / 2 - RING)} width={BADGE - RING * 2} height={BADGE - RING * 2}
              preserveAspectRatio={`${FLAG_FOCUS[leader!.nation.code] ?? 'xMidYMid'} slice`} clipPath={`url(#badge-${uid}-${index})`} />
          </g>}
          <text x={left + total - text / 2} y={label.y} textAnchor="middle" dominantBaseline="middle">{label.name}</text>
        </g>;
      })}
    </g>
  </svg>;
}

export function TerritoryLegend() {
  const mine = useMine();
  return <ul className="ls-territory-legend">{occupationStandings.map(item => <li key={item.nation.code} className={item.nation.code === mine ? 'is-mine' : undefined}>
    <i style={{ background: nationFill(item.nation) }} aria-hidden="true" />
    <span className="flag" aria-hidden="true"><FlagIcon nation={item.nation} size={15} /></span><span className="name">{item.nation.label}</span>
    <strong>{item.districts ? `${item.districts}개 구` : '-'}</strong>
  </li>)}</ul>;
}
