import * as THREE from 'three';
import { mapLabelName } from './map-label';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createBusanTerrain, FLOOR_STYLES, mapPosition, type FloorStyle } from './busan-terrain';
import { createMarkerLayer, type MapSprite } from './busan-markers';
import { createDistrictLayer } from './busan-districts';
import { createFeaturedLayer, createPlaceWeb, createRoutePath } from './busan-web';
import { FEATURED_COURSES } from './featured-courses';
import { courseStanding } from './course-standing';
import { districtLeader, getOccupation } from './occupation';
import { isFeaturedMapPlace, mapAttractions } from './map-places';
import { flagImage, nationByCode, teamColor } from './map-nations';
import { mapPriority, OVERVIEW_ZOOM, visibleMapSprites, type LocatedPlace } from './map-visibility';
import type { Place } from './types';
import { MAX_MAP_ZOOM } from './map-config';


export type MapLabel = { id: string; kind: MapSprite['kind']; place?: Place; count?: number; x: number; y: number; width: number; height: number;
  /** Round 14: zoomed in past the overview: landmark tags carry the occupier's flag and discount.
   * On the overview the course tags carry the nations instead, so landmark tags are the name alone. */
  detail?: boolean };
/** A place under the mouse: x/y is the top centre of its artwork in map pixels. */
export type MapHover = { place: Place; x: number; y: number; bottom: number; width: number };
type Callbacks = { onLabels: (labels: MapLabel[]) => void; onSelect: (place: Place) => void; onCluster?: (places: Place[]) => void; onHover?: (hover: MapHover | null) => void;
  /** Round 13: a featured course's name tag was tapped. */
  onCourse?: (id: string) => void };
export type BusanScene = {
  setPlaces: (places: Place[], options?: { searching?: boolean; selectedId?: string }) => void;
  setLabelElements: (elements: Map<string, HTMLButtonElement>) => void;
  activate: (id: string) => void;
  /** The traveller's nation code: its territory gets a pink rim (yellow on ?floor=kyro). */
  setMine: (code: string) => void;
  /** Switch the floor live: 'mine' (only your land), 'soft' (every nation) or, round 14, 'none' (the bare wireframe). */
  setFloor: (style: 'none' | 'mine' | 'soft') => void;
  /** Round 11: draw a recommended route over the map (map x/y per stop), or clear it.
   * from/to: the band of the map (shares of its height, 0 = top) left clear by the
   * map buttons and the place card; the route is framed inside it. */
  setRoute: (stops: { x: number; y: number }[] | null, options?: { from?: number; to?: number; color?: string }) => void;
  zoom: (direction: 1 | -1) => void;
  rotate: (direction: 1 | -1) => void;
  reset: () => void;
  dispose: () => void;
};
type ScreenSprite = { sprite: MapSprite; x: number; y: number; z: number };
type Box = { left: number; top: number; right: number; bottom: number };
type LabelPlacement = { label: MapLabel; sprite: MapSprite; offsetX: number; offsetY: number };
type LabelStyle = { element: HTMLButtonElement; transform: string; visibility: string };
const overlaps = (a: Box,b: Box) => a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;

// Round 11: the place web is the board. Dots are places, lines join neighbours,
// and the pink triangles between places your nation holds are your land; the
// 우리 점령지 / 전체 switch shows every nation's web (?floor=web-all).
// Round 12: only the land stays (?dots=1 adds the dots and lines back), and the
// four featured courses (추천 코스 A~D) are drawn as dashed lines on top.
// Round 13: five themed courses in their own colours, drawn on every floor, so
// ?floor=none is the first design (the wireframe) with the courses on it.
// ?floor=mine keeps round 8's pink districts (switch: round 6 ?floor=soft),
// ?floor=kyro round 5, ?floor=flag round 4, ?floor=none no territory; ?mesh=0 hides the wireframe.
/** Round 15: the shop's "구마다 방문 1위 나라" map is the default: every district in
 * its first nation's pastel over the wireframe, with a flag name tag per district.
 * (Round 14's wireframe-first default stays at ?floor=none, its toggles at ?floor=wire-mine|wire-all.) */
const DEFAULT_FLOOR: FloorStyle = 'soft';
/** Round 12: opens wide enough to show all four featured courses (A~D); ?zoom=1.45 is round 11's closer start. */
const WEB_START_ZOOM = Number(new URLSearchParams(typeof window==='undefined'?'':window.location.search).get('zoom'))||1.1;
/** Your own territory on the default floor: the app's soft pink. */
const MINE_PINK='#f6b5d7';
const DEFAULT_FLAG_OPACITY = .8;
/** Landmark name tags sit on the art itself, this far up from its bottom (share
 * of the art's height): on 광안대교 that is the band between sea and sand. */
const TAG_ON_ART = .2;
/** Crowded art shrinks to this size (share) before its tag is dropped. */
const CROWDED_ART = .78;

/** Camera motion stays outside React; the marker batch has one draw call. */
export function createBusanScene(host: HTMLDivElement, compass: HTMLElement | null, onLost: () => void, callbacks: Callbacks, options: { mine?: string } = {}): BusanScene {
  const renderer = new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.setClearColor(0xffffff,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden','true');host.prepend(renderer.domElement);
  const scene=new THREE.Scene();
  // Each district is tinted with the pastel colour of the nation with the most visitors.
  // ?floor=flag|solid|wash|edge|glow compares how the colours sit on the ground.
  const requested=new URLSearchParams(window.location.search).get('floor') as FloorStyle|null;
  let style:FloorStyle=requested&&FLOOR_STYLES.includes(requested)?requested:DEFAULT_FLOOR;
  const glows=style==='glow'?mapAttractions.filter(isFeaturedMapPlace).map(place=>{const nation=getOccupation(place).nation;return{x:place.x,y:place.y,color:nation.soft,accent:nation.softAccent};}):[];
  // ?flag=0.2..1 sets how strongly the flags cover the land (default .8).
  const flagParam=Number(new URLSearchParams(window.location.search).get('flag'));
  const flagOpacity=flagParam>0&&flagParam<=1?flagParam:DEFAULT_FLAG_OPACITY;
  const mesh=new URLSearchParams(window.location.search).get('mesh')!=='0';
  // Round 12: the web floor is land only; ?dots=1 brings back round 11's dots and lines.
  const showDots=new URLSearchParams(window.location.search).get('dots')==='1';
  let mine=options.mine;
  // Floors that outline every nation's territory and flag each district name.
  const territories=()=>style==='soft'||style==='kyro';
  // Floors repainted when your nation changes.
  const marksMine=()=>territories()||style==='mine'||isWeb();
  // Round 10 preview: ?floor=web joins places into a web; triangles your nation holds are your land.
  const isWeb=()=>style==='web'||style==='web-all'||isWire();
  // Round 14: the land web laid over the wireframe (the default floor's toggle).
  const isWire=()=>style==='wire-mine'||style==='wire-all';
  // Round 15: the floor family the page opened with; the toggle stays inside it.
  const family=isWire()?'wire':isWeb()?'web':'district';
  const buildTerrain=()=>{
    if(!isWeb())return buildDistrictFloor();
    const group=createBusanTerrain(undefined,{style:'none',mesh:isWire()&&mesh,onUpdate:()=>requestRender()});
    group.add(createPlaceWeb(mapAttractions.map(place=>({x:place.x,y:place.y,owner:getOccupation(place).nation.code})),{
      mine:mine??'',mode:style==='web'||style==='wire-mine'?'mine':'all',mineColor:MINE_PINK,mineLine:'#e26aba',net:showDots,
      // Every-nation view: each rival in its one saturated team colour, so no rival reads as your pink.
      colorFor:code=>nationByCode(code)?.team??'#ffffff',
    }));
    return group;
  };
  const buildDistrictFloor=()=>createBusanTerrain(style==='none'?undefined:district=>{
    const leader=districtLeader(district);
    if(!leader)return undefined;
    if(style==='mine')return leader.nation.code===mine?{color:MINE_PINK,mine:true}:undefined;
    if(style==='soft')return{color:leader.nation.pastel,mine:leader.nation.code===mine};
    if(style==='kyro')return{color:teamColor(leader.nation,mine),mine:leader.nation.code===mine};
    return{color:leader.nation.soft,accent:leader.nation.softAccent,flag:flagImage(leader.nation)};
  },{style,glows,flagOpacity,mesh,onUpdate:()=>requestRender()});
  let terrain=buildTerrain();scene.add(terrain);
  // Round 12: the featured courses, the only lines on the home map (hidden while a card draws its route).
  // Round 13: on every floor, each in its own colour, with tappable name tags.
  const placeById=new Map(mapAttractions.map(place=>[place.id,place]));
  // Round 14: each tag carries the flag of the nation winning the course and its discount.
  const featured=createFeaturedLayer(FEATURED_COURSES.map(course=>{
    const leader=courseStanding(course).leader;
    return{id:course.id,letter:course.letter,title:course.title,color:course.color,tag:course.tag,
      leader:leader?{code:leader.nation.code,flag:flagImage(leader.nation),discount:leader.discount}:undefined,
      stops:course.stops.flatMap(id=>{const place=placeById.get(id);return place?[{x:place.x,y:place.y}]:[];})};
  }),()=>requestRender(),options.mine);
  scene.add(featured.object);
  const disposeTerrain=(group:THREE.Group)=>group.traverse(object=>{
    if('geometry'in object)(object.geometry as THREE.BufferGeometry).dispose();
    if('material'in object){const material=object.material as THREE.Material|THREE.Material[];(Array.isArray(material)?material:[material]).forEach(item=>{(item as THREE.MeshLambertMaterial).map?.dispose();item.dispose();});}
  });
  const buildDistricts=()=>createDistrictLayer(territories()?{
    flagFor:district=>{const leader=districtLeader(district);return leader?flagImage(leader.nation):undefined;},
    onUpdate:()=>{layoutDirty=true;requestRender();},
  }:{});
  // Round 9: district names off by default (travellers don't think in 구); ?names=1 shows them.
  // Round 15: like the shop map, the every-nation floor names each district with its flag; ?names=0 hides them.
  const namesParam=new URLSearchParams(window.location.search).get('names');
  const showNames=()=>namesParam==='1'||(namesParam!=='0'&&territories());
  let districts=buildDistricts();districts.object.visible=showNames();scene.add(districts.object);
  scene.add(new THREE.HemisphereLight(0xffffff,0xc4b5e2,.9));
  const sunlight=new THREE.DirectionalLight(0xffffff,1.1);sunlight.position.set(-4,10,5);scene.add(sunlight);
  const camera=new THREE.OrthographicCamera(-5,5,7,-7,.1,70);camera.position.set(0,10.5,7.2);
  const controls=new OrbitControls(camera,host);
  controls.target.set(0,.15,0);
  controls.enableDamping=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.dampingFactor=.13;controls.rotateSpeed=.48;controls.panSpeed=.65;controls.zoomSpeed=.65;
  controls.minZoom=.8;controls.maxZoom=MAX_MAP_ZOOM;controls.zoomToCursor=true;
  controls.minPolarAngle=.12;controls.maxPolarAngle=Math.PI/2.55;
  controls.screenSpacePanning=false;controls.cursor.copy(controls.target);controls.maxTargetRadius=7;
  // Round 13: every floor opens wide enough to show all five courses.
  camera.zoom=WEB_START_ZOOM;camera.updateProjectionMatrix();
  controls.update();controls.saveState();
  let route:THREE.Group|null=null;

  let width=1,height=1,frame=0,rendered=0,disposed=false,visible=true,rendering=false;
  let interacting=false,settled=true,layoutDirty=true,snapshotDirty=true,settleTimer=0;
  let points:LocatedPlace[]=[],sprites:MapSprite[]=[],labels:MapLabel[]=[];
  let selectedId:string|undefined,searching=false,placeKey='';
  let labelElements = new Map<string, HTMLButtonElement>();
  let labelPlacements: LabelPlacement[] = [];
  const labelStyles = new Map<string, LabelStyle>();
  const labelSizes = new Map<string, { width: number; height: number }>();
  const textContext = document.createElement('canvas').getContext('2d');
  if (textContext) textContext.font = '600 10px Pretendard, -apple-system, sans-serif';
  let domLabelUpdates = 0;
  const projected=new THREE.Vector3(),north=new THREE.Vector3(),center=new THREE.Vector3();
  const markerLayer=createMarkerLayer(relayout=>{if(relayout)layoutDirty=true;snapshotDirty=true;requestRender();});scene.add(markerLayer.mesh);

  function moving(value:boolean) {
    const next=String(value);
    if(host.dataset.moving!==next)host.dataset.moving=next;
  }
  function screen(sprite:MapSprite):ScreenSprite {
    projected.copy(sprite.position).project(camera);
    return {sprite,x:(projected.x+1)*width/2,y:(1-projected.y)*height/2,z:projected.z};
  }
  function inFrame(item:ScreenSprite) {
    // Include partially visible artwork at the viewport edge, not only its anchor.
    const half = item.sprite.width / 2;
    return item.z > -1 && item.z < 1 && item.x + half >= 0 && item.x - half <= width
      && item.y >= 0 && item.y - item.sprite.height <= height;
  }
  function screenSprites() { return sprites.map(screen).filter(inFrame); }
  function sizeFor(place: Place, kind: MapSprite['kind']) {
    const detail = kind === 'landmark' && camera.zoom >= OVERVIEW_ZOOM;
    const key = `${kind}:${detail}:${place.name}`;
    const cached = labelSizes.get(key);
    if (cached) return cached;
    const name = mapLabelName(place.name);
    const textWidth = textContext?.measureText(name).width ?? name.length * 10;
    // Compact one-line pill. Landmark labels carry the occupier's flag; pins
    // already show it on the map, so their labels are the name alone.
    // Landmark labels also carry the occupier's discount chip (round 7).
    const extra = detail ? 70 : 20;
    const labelWidth = Math.min(160, Math.max(detail ? 88 : 40, Math.ceil(textWidth) + extra));
    const size = { width: labelWidth, height: 22 };
    labelSizes.set(key, size);
    return size;
  }
  function updateLabelPositions() {
    // At most 24 nodes track the camera. React and label selection remain idle.
    for (const placement of labelPlacements) {
      const element = labelElements.get(placement.label.id);
      if (!element) continue;
      const position = screen(placement.sprite);
      const x = Math.round((position.x + placement.offsetX) * 4) / 4;
      const y = Math.round((position.y + placement.offsetY) * 4) / 4;
      const label = placement.label;
      const visibility = position.z > -1 && position.z < 1 && x + label.width / 2 >= 0
        && x - label.width / 2 <= width && y + label.height >= 0 && y <= height ? 'visible' : 'hidden';
      const transform = `translate3d(${x}px,${y}px,0) translateX(-50%)`;
      const previous = labelStyles.get(label.id);
      if (previous?.element !== element || previous.transform !== transform) {
        element.style.transform = transform;
        domLabelUpdates++;
      }
      if (previous?.element !== element || previous.visibility !== visibility) {
        element.style.visibility = visibility;
        domLabelUpdates++;
      }
      labelStyles.set(label.id, { element, transform, visibility });
    }
  }
  function rebuildMarkers() {
    sprites = visibleMapSprites(points, camera.zoom, selectedId, searching);
    markerLayer.setMarkers(sprites);
    const reserved: Box[] = [
      { left: 0, top: 0, right: 215, bottom: 138 },
      // Live territory ticker above the rotate buttons.
      { left: 0, top: height - 140, right: width - 62, bottom: height - 102 },
      { left: width - 65, top: 0, right: width, bottom: 70 },
      { left: width - 62, top: height - 174, right: width, bottom: height },
      { left: 0, top: height - 100, right: 94, bottom: height },
      { left: 0, top: height - 49, right: width, bottom: height },
    ];
    const occupied = [...reserved];
    const visibleSprites = screenSprites().sort((a, b) =>
      (a.sprite.place ? mapPriority(a.sprite.place, selectedId) : 30) - (b.sprite.place ? mapPriority(b.sprite.place, selectedId) : 30));
    const artTop = (item: ScreenSprite) => item.y - item.sprite.height * markerLayer.artHeight(item.sprite);
    const artBox = (item: ScreenSprite): Box => ({
      left: item.x - item.sprite.width / 2 + 3, right: item.x + item.sprite.width / 2 - 3,
      top: artTop(item) + 3, bottom: item.y - item.sprite.height * markerLayer.artBottom(item.sprite) - 3,
    });
    const placements: LabelPlacement[] = [];
    const placedArt: { id: string; box: Box }[] = [];
    let placeLabels = 0, clusterLabels = 0, resized = false;
    // Landmark name tags are stuck onto the lower part of their own art, the
    // same spot for every landmark, never flipped above or below. When tags or
    // art crowd, the lower-priority art shrinks (its tag moves with it); if it
    // is still crowded, that tag is left out rather than moved elsewhere.
    const tagOnArt = (item: ScreenSprite, size: { width: number; height: number }) => {
      const cx = THREE.MathUtils.clamp(item.x, size.width / 2 + 5, width - size.width / 2 - 5);
      const bottom = markerLayer.artBottom(item.sprite), top = markerLayer.artHeight(item.sprite);
      const cy = item.y - item.sprite.height * (bottom + (top - bottom) * TAG_ON_ART) - size.height / 2;
      return { x: cx, y: cy, box: { left: cx - size.width / 2 - 2, top: cy - 2, right: cx + size.width / 2 + 2, bottom: cy + size.height + 2 } };
    };
    const tagFits = (tag: { x: number; box: Box }, item: ScreenSprite) => Math.abs(tag.x - item.x) <= 42
      && tag.box.left >= 2 && tag.box.right <= width - 2 && tag.box.top >= 2 && tag.box.bottom <= height - 2
      && !occupied.some(other => overlaps(tag.box, other));
    // Art may touch its neighbours; it is crowded when a tag lands on other art
    // or a quarter of this art hides behind another.
    const shared = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const crowdsArt = (item: ScreenSprite, tag: { box: Box }) => {
      const own = artBox(item), area = Math.max(1, (own.right - own.left) * (own.bottom - own.top));
      return placedArt.some(other => overlaps(tag.box, other.box) || shared(own, other.box) / area > .25);
    };
    for (const item of visibleSprites) {
      if (item.sprite.kind !== 'landmark') continue;
      const size = sizeFor(item.sprite.place!, 'landmark');
      let tag = tagOnArt(item, size);
      if (!tagFits(tag, item) || crowdsArt(item, tag)) {
        const scaled = Math.round(item.sprite.width * CROWDED_ART);
        item.sprite.width = item.sprite.height = scaled; resized = true;
        tag = tagOnArt(item, size);
      }
      placedArt.push({ id: item.sprite.id, box: artBox(item) });
      if (placeLabels >= 18 || !tagFits(tag, item)) continue;
      occupied.push(tag.box);
      const label: MapLabel = { id: item.sprite.id, kind: 'landmark', x: tag.x, y: tag.y, ...size, place: item.sprite.place, detail: camera.zoom >= OVERVIEW_ZOOM };
      placements.push({ label, sprite: item.sprite, offsetX: tag.x - item.x, offsetY: tag.y - item.y });
      placeLabels++;
    }
    if (resized) markerLayer.setMarkers(sprites);
    const artwork = visibleSprites.map(item => ({ id: item.sprite.id, box: artBox(item) }));
    for (const item of visibleSprites) {
      const { sprite, x, y } = item;
      if (sprite.kind === 'landmark') continue;
      if (sprite.kind === 'cluster' ? clusterLabels >= 6 : placeLabels >= 18) continue;
      const size = sprite.kind === 'cluster' ? { width: 44, height: 44 } : sizeFor(sprite.place!, sprite.kind);
      // Pins keep the four-way search.
      const candidates = sprite.kind === 'cluster' ? [{ x, y: y - 39 }] : [
        { x, y: y + 4 },
        { x, y: y - sprite.height - size.height - 4 },
        { x: x + sprite.width / 2 + size.width / 2 + 4, y: y - sprite.height / 2 - size.height / 2 },
        { x: x - sprite.width / 2 - size.width / 2 - 4, y: y - sprite.height / 2 - size.height / 2 },
      ];
      let choice: { x: number; y: number; box: Box; score: number } | undefined;
      for (const [index, candidate] of candidates.entries()) {
        // Keep edge labels in view only when a short adjustment is sufficient.
        const cx = sprite.kind === 'cluster' ? candidate.x : THREE.MathUtils.clamp(candidate.x, size.width / 2 + 5, width - size.width / 2 - 5);
        const cy = sprite.kind === 'cluster' ? candidate.y : THREE.MathUtils.clamp(candidate.y, 5, height - size.height - 5);
        if (Math.hypot(cx - candidate.x, cy - candidate.y) > 42) continue;
        const box = { left: cx - size.width / 2 - 2, top: cy - 2, right: cx + size.width / 2 + 2, bottom: cy + size.height + 2 };
        if (box.left < 2 || box.right > width - 2 || box.top < 2 || box.bottom > height - 2 || occupied.some(other => overlaps(box, other))) continue;
        const coveredArt = artwork.filter(other => other.id !== sprite.id && overlaps(box, other.box)).length;
        const score = coveredArt * 10 + index + Math.hypot(cx - candidate.x, cy - candidate.y) / 20;
        if (!choice || score < choice.score) choice = { x: cx, y: cy, box, score };
      }
      if (!choice) continue;
      occupied.push(choice.box);
      const label: MapLabel = { id: sprite.id, kind: sprite.kind, x: choice.x, y: choice.y, ...size,
        ...(sprite.kind === 'cluster' ? { count: sprite.members.length } : { place: sprite.place }) };
      placements.push({ label, sprite, offsetX: choice.x - x, offsetY: choice.y - y });
      if (sprite.kind === 'cluster') clusterLabels++; else placeLabels++;
    }
    labelPlacements = placements;
    labels = placements.map(placement => placement.label);
    // District names are ground text kept clear of art, pins, labels and (round 15) the
    // course lines and tags: a covered name moves to another spot in its district, else hides.
    const toScreen=(position:THREE.Vector3)=>{projected.copy(position).project(camera);return{x:(projected.x+1)*width/2,y:(1-projected.y)*height/2};};
    const blockers = [...artwork.map(item => item.box), ...placements.map(placement => ({
      left: placement.label.x - placement.label.width / 2, right: placement.label.x + placement.label.width / 2,
      top: placement.label.y, bottom: placement.label.y + placement.label.height,
    }))];
    measureCorners();
    const course = featured.blockers(toScreen);
    blockers.push(...course.tags, ...overlays());
    const spotOf = districts.names().map(name => {
      if (camera.zoom < name.minZoom) return 0;
      const boxes = name.spots.map(position => {
        const { x, y } = toScreen(position);
        return { left: x - name.width / 2 - 2, right: x + name.width / 2 + 2, top: y - name.height / 2, bottom: y + name.height / 2 };
      });
      const inView = (box: Box) => box.left >= 4 && box.right <= width - 4 && box.top >= 4 && box.bottom <= height - 4;
      // A spot clear of everything; failing that (a district a course runs right
      // across, like 영도), one that sits only on a line: the tag is drawn over it there.
      for (const lines of [course.lines, []]) {
        const spot = boxes.findIndex(box => inView(box) && !blockers.some(other => overlaps(box, other)) && !lines.some(other => overlaps(box, other)));
        if (spot >= 0) { blockers.push(boxes[spot]); return spot; }
      }
      // Nothing free on screen: a name whose usual spot is off screen keeps it.
      const first = boxes[0];
      return first.right < 0 || first.left > width || first.bottom < 0 || first.top > height ? 0 : -1;
    });
    districts.setPlacement(spotOf);
    callbacks.onLabels(labels);
    layoutDirty = false;
    snapshotDirty = true;
  }
  /** Round 15: the chips, buttons and ticker laid over the map (host px), which names keep clear of. */
  function overlays():Box[] {
    const frame=host.parentElement;if(!frame)return[];
    const base=host.getBoundingClientRect();
    return [...frame.querySelectorAll('.glass, .orbit-view-label')].filter(element=>!host.contains(element)).map(element=>{
      const rect=element.getBoundingClientRect();
      return{left:rect.left-base.left,right:rect.right-base.left,top:rect.top-base.top,bottom:rect.bottom-base.top};
    }).filter(box=>box.right>box.left&&box.bottom>box.top);
  }
  /** Round 16: the corner buttons (rotate, zoom) course tags move off, and the ticker they keep clear of. */
  let corners:Box[]=[],ticker:Box[]=[];
  const measureCorners=()=>{
    const base=host.getBoundingClientRect();
    const boxes=(selector:string)=>[...(host.parentElement?.querySelectorAll(selector)??[])].map(element=>{const rect=element.getBoundingClientRect();return{left:rect.left-base.left,right:rect.right-base.left,top:rect.top-base.top,bottom:rect.bottom-base.top};}).filter(box=>box.right>box.left&&box.bottom>box.top);
    corners=boxes('.orbit-rotate, .orbit-zoom');ticker=boxes('.occ-ticker');
  };
  function publishSnapshot() {
    const visibleSprites=screenSprites();
    const values:Record<string,string>={
      frames:String(rendered),zoom:camera.zoom.toFixed(3),azimuth:controls.getAzimuthalAngle().toFixed(3),polar:controls.getPolarAngle().toFixed(3),
      drawCalls:String(renderer.info.render.calls),triangles:String(renderer.info.render.triangles),
      placeCount:String(points.length),markerCount:String(points.length),visibleMarkers:String(visibleSprites.length),
      labelCount:String(labels.length),domLabelUpdates:String(domLabelUpdates),clusterCount:String(visibleSprites.filter(item=>item.sprite.kind==='cluster').length),
      instances:String(sprites.length),landmarkCount:String(sprites.filter(sprite=>sprite.kind==='landmark').length),
      loadedImages:String(markerLayer.loadedImages),targetX:controls.target.x.toFixed(3),targetZ:controls.target.z.toFixed(3),
      detail:String(camera.zoom>=1.6),layout:'settled',level:camera.zoom<1.6?'overview':camera.zoom<6?'neighborhood':'close',
    };
    for(const [key,value] of Object.entries(values))if(host.dataset[key]!==value)host.dataset[key]=value;
    snapshotDirty=false;
  }
  function render() {
    frame=0;
    if(disposed||!visible||document.hidden)return;
    rendering=true;const moved=controls.update();rendering=false;
    if(settled&&!interacting&&layoutDirty)rebuildMarkers();
    const worldPerPixel=(camera.right-camera.left)/(Math.max(width,1)*camera.zoom);
    districts.update({worldPerPixel,zoom:camera.zoom,azimuth:controls.getAzimuthalAngle(),polar:controls.getPolarAngle()});
    // Round 14: course tags are kept inside the screen edges.
    featured.update(worldPerPixel,position=>{projected.copy(position).project(camera);return{x:(projected.x+1)*width/2,y:(1-projected.y)*height/2};},width,corners,ticker);
    renderer.render(scene,camera);rendered++;
    updateLabelPositions();
    if(compass) {
      center.copy(controls.target).project(camera);north.copy(controls.target);north.z-=1;north.project(camera);
      const angle=Math.atan2((north.x-center.x)*width,(north.y-center.y)*height);
      compass.style.transform=`rotate(${angle}rad)`;
    }
    if(settled&&!interacting&&!moved) {
      moving(false);
      if(snapshotDirty)publishSnapshot();
    }
    if(moved&&controls.enableDamping)requestRender();
  }
  function requestRender() {
    if(!frame&&!disposed&&visible&&!document.hidden&&!rendering)frame=requestAnimationFrame(render);
  }
  function changed() {
    settled=false;layoutDirty=true;snapshotDirty=true;moving(true);hoverAt(null);
    window.clearTimeout(settleTimer);
    settleTimer=window.setTimeout(()=>{settled=true;requestRender();},140);
    requestRender();
  }
  function startInteraction() {interacting=true;moving(true);hoverAt(null);}
  function endInteraction() {interacting=false;changed();}
  function resize() {
    width=host.clientWidth;height=host.clientHeight;if(!width||!height)return;
    const aspect=width/height,viewWidth=Math.max(9.8,8.5*aspect);
    camera.left=-viewWidth/2;camera.right=viewWidth/2;camera.top=viewWidth/aspect/2;camera.bottom=-camera.top;
    camera.updateProjectionMatrix();renderer.setSize(width,height);markerLayer.setViewport(width,height);
    measureCorners();
    layoutDirty=true;snapshotDirty=true;requestRender();
  }
  function focus(position:THREE.Vector3,zoomLevel:number) {
    // Stop old damping before a deliberate recenter, without changing the angle.
    const damping=controls.enableDamping;controls.enableDamping=false;controls.update();
    const shift=position.clone().sub(controls.target);camera.position.add(shift);controls.target.copy(position);controls.cursor.copy(position);
    camera.zoom=THREE.MathUtils.clamp(zoomLevel,controls.minZoom,controls.maxZoom);camera.updateProjectionMatrix();controls.update();controls.enableDamping=damping;
    changed();
  }
  function activate(id:string) {
    if(gesture.blocked)return;
    const sprite=sprites.find(item=>item.id===id);
    if(!sprite) {
      const point=points.find(item=>item.place.id===id);
      if(point)callbacks.onSelect(point.place);
      return;
    }
    if(sprite.kind==='cluster') {
      if(camera.zoom>=controls.maxZoom-.05)callbacks.onCluster?.(sprite.members);
      else focus(sprite.position,Math.min(controls.maxZoom,Math.max(camera.zoom*1.8,camera.zoom+1)));
    } else if(sprite.place)callbacks.onSelect(sprite.place);
  }
  function pick(clientX:number,clientY:number) {
    // Read geometry only on a deliberate tap, never once per animation frame.
    const rect=host.getBoundingClientRect(),x=clientX-rect.left,y=clientY-rect.top;
    // Round 13: a course name tag sits above the landmark art, so it wins the tap.
    const course=callbacks.onCourse&&featured.tagAt(x,y,position=>{projected.copy(position).project(camera);return{x:(projected.x+1)*width/2,y:(1-projected.y)*height/2};});
    if(course){callbacks.onCourse!(course);return;}
    const hits=screenSprites().filter(item=>{
      const padding=item.sprite.kind==='pin'?12:4;
      return Math.abs(item.x-x)<=item.sprite.width/2+padding&&y>=item.y-item.sprite.height-padding&&y<=item.y+padding;
    }).sort((a,b)=>Math.hypot(a.x-x,a.y-a.sprite.height/2-y)-Math.hypot(b.x-x,b.y-b.sprite.height/2-y));
    if(!hits.length)return;
    const hit=hits[0];
    if(camera.zoom>=10) {
      const samePosition=hits.filter(item=>Math.hypot(item.x-hit.x,item.y-hit.y)<10).flatMap(item=>item.sprite.members);
      const unique=[...new Map(samePosition.map(place=>[place.id,place])).values()];
      if(unique.length>1){callbacks.onCluster?.(unique);return;}
    }
    activate(hit.sprite.id);
  }
  const pointers=new Set<number>();
  let gesture={x:0,y:0,blocked:false,button:false,markerId:''};
  function pointerDown(event:PointerEvent) {
    if(event.button!==0)return;
    if(!pointers.size) {
      const target=event.target as HTMLElement;
      gesture={x:event.clientX,y:event.clientY,blocked:false,button:!!target.closest('button,a'),markerId:target.closest('[data-marker-id]')?.getAttribute('data-marker-id')||''};
    }
    pointers.add(event.pointerId);if(pointers.size>1)gesture.blocked=true;
  }
  function pointerMove(event:PointerEvent) {
    if(pointers.has(event.pointerId)&&Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)>7)gesture.blocked=true;
    // Mouse hover only (touch uses the tap preview): one lookup per frame at most.
    if(!pointers.size&&event.pointerType==='mouse'&&callbacks.onHover) {
      hoverPending={x:event.clientX,y:event.clientY,target:event.target as HTMLElement};
      if(!hoverFrame)hoverFrame=requestAnimationFrame(()=>{hoverFrame=0;hoverAt(hoverPending);});
    }
  }
  let hoverFrame=0,hoverId='',hoverPending:{x:number;y:number;target:HTMLElement}|null=null;
  function hoverAt(at:{x:number;y:number;target:HTMLElement}|null) {
    let hit:ScreenSprite|undefined;
    if(at&&!interacting&&settled) {
      const markerId=at.target.closest('[data-marker-id]')?.getAttribute('data-marker-id');
      const all=screenSprites();
      if(markerId)hit=all.find(item=>item.sprite.id===markerId);
      else {
        const rect=host.getBoundingClientRect(),x=at.x-rect.left,y=at.y-rect.top;
        hit=all.filter(item=>Math.abs(item.x-x)<=item.sprite.width/2&&y>=item.y-item.sprite.height*markerLayer.artHeight(item.sprite)&&y<=item.y+4)
          .sort((a,b)=>Math.hypot(a.x-x,a.y-a.sprite.height/2-y)-Math.hypot(b.x-x,b.y-b.sprite.height/2-y))[0];
      }
    }
    const place=hit&&hit.sprite.kind!=='cluster'?hit.sprite.place:undefined;
    const id=place?hit!.sprite.id:'';
    if(id===hoverId)return;
    hoverId=id;
    callbacks.onHover?.(place&&hit?{place,x:hit.x,y:hit.y-hit.sprite.height*markerLayer.artHeight(hit.sprite),bottom:hit.y,width:hit.sprite.width}:null);
  }
  function pointerLeave(){hoverPending=null;hoverAt(null);}
  function pointerUp(event:PointerEvent) {
    const tracked=pointers.delete(event.pointerId);
    if(tracked&&!pointers.size&&!gesture.blocked) {
      if(gesture.markerId)activate(gesture.markerId);
      else if(!gesture.button)pick(event.clientX,event.clientY);
    }
  }
  function pointerCancel(event:PointerEvent) {pointers.delete(event.pointerId);gesture.blocked=true;}
  function visibility() {
    if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0;}
    else requestRender();
  }
  function lost(event:Event){event.preventDefault();onLost();}
  function keyboard(event:KeyboardEvent) {
    if(event.target!==host) {
      if(event.key==='Enter'||event.key===' ')gesture.blocked=false;
      return;
    }
    if(event.key==='+'||event.key==='='){event.preventDefault();zoom(1);}
    if(event.key==='-'){event.preventDefault();zoom(-1);}
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();controls.rotateLeft(event.key==='ArrowLeft'?.15:-.15);requestRender();}
    if(event.key==='ArrowUp'||event.key==='ArrowDown'){event.preventDefault();controls.rotateUp(event.key==='ArrowUp'?.1:-.1);requestRender();}
    if(event.key==='Home'){event.preventDefault();reset();}
  }
  function zoom(direction:1|-1) {
    camera.zoom=THREE.MathUtils.clamp(camera.zoom*(direction===1?1.22:1/1.22),controls.minZoom,controls.maxZoom);
    camera.updateProjectionMatrix();controls.update();changed();
  }
  function reset() {
    const damping=controls.enableDamping;controls.enableDamping=false;controls.update();controls.cursor.set(0,.15,0);controls.reset();controls.enableDamping=damping;
    layoutDirty=true;snapshotDirty=true;changed();
  }
  const observer=new ResizeObserver(resize);observer.observe(host);
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)requestRender();else if(frame){cancelAnimationFrame(frame);frame=0;}});intersection.observe(host);
  controls.addEventListener('change',changed);controls.addEventListener('start',startInteraction);controls.addEventListener('end',endInteraction);
  host.addEventListener('keydown',keyboard);
  host.addEventListener('pointerdown',pointerDown,true);host.addEventListener('pointermove',pointerMove,true);host.addEventListener('pointerup',pointerUp,true);host.addEventListener('pointercancel',pointerCancel,true);host.addEventListener('pointerleave',pointerLeave);
  renderer.domElement.addEventListener('webglcontextlost',lost);document.addEventListener('visibilitychange',visibility);
  resize();
  // Font loading can change text widths; recompute once without any frame polling.
  void document.fonts?.ready.then(() => {
    if (disposed) return;
    labelSizes.clear();
    districts.redraw();
    if (textContext) textContext.font = '600 10px Pretendard, -apple-system, sans-serif';
    layoutDirty = true;
    requestRender();
  });

  return {
    setPlaces(next,options={}) {
      const nextKey=next.map(place=>place.id).join('|');
      const changedPlaces=nextKey!==placeKey,changedSearch=searching!==!!options.searching;
      selectedId=options.selectedId;searching=!!options.searching;
      if(changedPlaces) {placeKey=nextKey;points=next.map(place=>({place,position:mapPosition(place.x,place.y).add(new THREE.Vector3(0,.12,0))}));}
      if(searching&&points.length&&(changedPlaces||changedSearch)) {
        const position=new THREE.Vector3();points.forEach(point=>position.add(point.position));position.multiplyScalar(1/points.length);
        const bounds=new THREE.Box3().setFromPoints(points.map(point=>point.position));
        const span=Math.max(bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z);
        focus(position,points.length<=2?Math.max(camera.zoom,2.5):THREE.MathUtils.clamp(6/Math.max(span,1),1,4));
      } else {layoutDirty=true;snapshotDirty=true;settled=true;requestRender();}
    },
    setLabelElements(elements) {
      labelElements = new Map(elements);
      labelStyles.clear();
      snapshotDirty = true;
      requestRender();
    },
    activate,zoom,
    setMine(code) {
      // Only the territory floors paint your own nation differently.
      if(code===mine||disposed)return;
      mine=code;
      featured.setMine(code);
      if(!marksMine())return;
      scene.remove(terrain);disposeTerrain(terrain);
      terrain=buildTerrain();scene.add(terrain);requestRender();
    },
    setFloor(requestedFloor) {
      // Each family keeps to itself: the district floors (default), round 14's wireframe
      // web (?floor=wire-*) and the round 10~13 web (?floor=web*).
      const next:FloorStyle=family==='web'?(requestedFloor==='soft'?'web-all':'web')
        :family==='wire'?(requestedFloor==='soft'?'wire-all':requestedFloor==='mine'?'wire-mine':'none')
        :requestedFloor;
      if(next===style||disposed)return;
      const flags=territories();
      style=next;
      scene.remove(terrain);disposeTerrain(terrain);
      terrain=buildTerrain();scene.add(terrain);
      // District names carry flags only on the every-nation floors.
      if(flags!==territories()){
        scene.remove(districts.object);districts.dispose();
        districts=buildDistricts();scene.add(districts.object);
      }
      districts.object.visible=showNames();
      layoutDirty=true;snapshotDirty=true;requestRender();
    },
    setRoute(stops,options={}) {
      if(disposed)return;
      if(route){scene.remove(route);disposeTerrain(route);route=null;}
      featured.object.visible=!(stops&&stops.length>1);
      if(stops&&stops.length>1){
        route=createRoutePath(stops,options.color);scene.add(route);
        // Frame the whole route in the visible band above the card, at the current angle.
        const from=THREE.MathUtils.clamp(options.from??0,0,.6),to=THREE.MathUtils.clamp(options.to??1,from+.2,1);
        const middle=1-(from+to),half=to-from;
        const world=stops.map(stop=>mapPosition(stop.x,stop.y));
        const center=new THREE.Vector3();world.forEach(point=>center.add(point));center.multiplyScalar(1/world.length);
        const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion),up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);
        let halfX=.4,halfY=.3;
        for(const point of world){const offset=point.clone().sub(center);halfX=Math.max(halfX,Math.abs(offset.dot(right)));halfY=Math.max(halfY,Math.abs(offset.dot(up)));}
        const fit=Math.min(.8*camera.right/halfX,.82*half*camera.top/halfY);
        // Stay in the clean overview (landmarks only, no pin clusters) while a route is shown.
        const zoomLevel=THREE.MathUtils.clamp(fit,1.2,OVERVIEW_ZOOM-.05);
        const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();
        const lean=forward.dot(up)||1;
        const target=center.clone().sub(forward.multiplyScalar(middle*camera.top/(zoomLevel*lean)));
        focus(target,zoomLevel);
      }
      requestRender();
    },
    rotate(direction){controls.rotateLeft(direction*.25);requestRender();},
    reset,
    dispose() {
      disposed=true;cancelAnimationFrame(frame);cancelAnimationFrame(hoverFrame);host.removeEventListener('pointerleave',pointerLeave);window.clearTimeout(settleTimer);
      observer.disconnect();intersection.disconnect();document.removeEventListener('visibilitychange',visibility);
      host.removeEventListener('keydown',keyboard);
      host.removeEventListener('pointerdown',pointerDown,true);host.removeEventListener('pointermove',pointerMove,true);host.removeEventListener('pointerup',pointerUp,true);host.removeEventListener('pointercancel',pointerCancel,true);
      renderer.domElement.removeEventListener('webglcontextlost',lost);
      controls.removeEventListener('change',changed);controls.removeEventListener('start',startInteraction);controls.removeEventListener('end',endInteraction);controls.dispose();markerLayer.dispose();districts.dispose();
      disposeTerrain(terrain);if(route)disposeTerrain(route);featured.dispose();
      renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();points=[];sprites=[];labelPlacements=[];labelElements.clear();labelStyles.clear();labelSizes.clear();
    },
  };
}
