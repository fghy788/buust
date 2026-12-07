import * as THREE from 'three';
import { DISTRICT_LABELS } from './busan-geo';
import { terrainHeight } from './busan-terrain';
import { territoryRuns } from './busan-territory';

export type DistrictView = { worldPerPixel: number; zoom: number; azimuth: number; polar: number };
export type DistrictLayer = {
  object: THREE.Group;
  /** Keeps names at a constant screen size and facing the camera. */
  update: (view: DistrictView) => void;
  /** Redraw the name atlas once web fonts are ready. */
  redraw: () => void;
  /** District names: the spots each may sit on (its usual spot first, round 15)
   * with the approximate on-screen size of its tag. */
  names: () => { spots: THREE.Vector3[]; minZoom: number; width: number; height: number }[];
  /** Round 15: the spot each name sits on (index into its spots), or -1 to hide it
   * (every spot is under art, a course or another tag). */
  setPlacement: (spots: number[]) => void;
  dispose: () => void;
};

const toWorld = (x: number, y: number, lift: number) => new THREE.Vector3((x - 300) / 60, terrainHeight(x, y) + lift, (y - 285) / 60);
const NAME_PX = 11;
/** The overview shows only landmarks and territory colours; names join when zooming in. */
const NAME_MIN_ZOOM = 1.6;
const ATLAS_WIDTH = 256, ATLAS_ROW = 48;
/** Round flag badge (round 6): a white-ringed coin, like a pin planted in the
 * district, instead of a rectangle pasted on the ground. */
const BADGE = 28, BADGE_RING = 3, FLAG_GAP = 6;
/** Where each flag's circle crop is centred (share of width, height): the US
 * canton must stay in view; the rest are centred. */
const FLAG_FOCUS: Record<string, [number, number]> = { us: [.36, .42] };
/** flagFor: the occupying nation's flag image per district. With flags, the
 * main district names show from the overview, so every territory says whose it
 * is (round 5). onUpdate: called when the flag images arrive. */
export type DistrictOptions = { flagFor?: (district: string) => string | undefined; onUpdate?: () => void };

/** Round 15: spots inside each district (its painted territory, clear of the
 * borders) where the name may move when its usual spot is covered, nearest first. */
let cachedSpots: { x: number; y: number }[][] | null = null;
function nameSpots() {
  if (cachedSpots) return cachedSpots;
  const W = 600, H = 530, runs = territoryRuns();
  const grid = new Int16Array(W * H).fill(-1);
  DISTRICT_LABELS.forEach((label, index) => {
    for (const [y, x0, x1] of runs.get(label.name) ?? []) grid.fill(index, y * W + x0, y * W + x1);
  });
  const at = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H ? -1 : grid[y * W + x];
  const around = [[-16, 0], [16, 0], [0, -8], [0, 8], [-16, -8], [16, 8], [-16, 8], [16, -8], [-8, 0], [8, 0]];
  cachedSpots = DISTRICT_LABELS.map((label, index) => {
    const found: { x: number; y: number; d: number }[] = [];
    for (let y = 8; y < H - 8; y += 5) for (let x = 16; x < W - 16; x += 5) {
      if (at(x, y) !== index || around.some(([dx, dy]) => at(x + dx, y + dy) !== index)) continue;
      found.push({ x, y, d: Math.hypot(x - label.x, y - label.y) });
    }
    found.sort((a, b) => a.d - b.d);
    const chosen = [{ x: label.x, y: label.y }];
    for (const spot of found) {
      if (chosen.length >= 40) break;
      if (chosen.every(other => Math.hypot(other.x - spot.x, other.y - spot.y) >= 15)) chosen.push(spot);
    }
    return chosen;
  });
  return cachedSpots;
}

/**
 * District names as ground-aligned quads sharing one small atlas (one draw call).
 * Borders and territory colours are painted into the terrain texture instead.
 */
export function createDistrictLayer({ flagFor, onUpdate }: DistrictOptions = {}): DistrictLayer {
  const object = new THREE.Group();
  object.name = 'busan-districts';
  const minZoomOf = (label: { minZoom: number }) => flagFor ? label.minZoom : Math.max(label.minZoom, NAME_MIN_ZOOM);
  const flags = DISTRICT_LABELS.map(label => flagFor?.(label.name));
  const flagImages = new Map<string, HTMLImageElement>();
  let disposed = false;

  // Name atlas: one row per district.
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_WIDTH;
  canvas.height = ATLAS_ROW * DISTRICT_LABELS.length;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  const textWidths = DISTRICT_LABELS.map(() => 0);
  function redraw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '700 30px Pretendard, -apple-system, "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    DISTRICT_LABELS.forEach((label, index) => {
      const y = index * ATLAS_ROW + ATLAS_ROW / 2;
      const text = ctx.measureText(label.name).width;
      const flag = flags[index] ? flagImages.get(flags[index]!) : undefined;
      // Flag first, then the name, centred together in the row.
      const content = text + (flag ? BADGE + FLAG_GAP : 0);
      textWidths[index] = Math.min(ATLAS_WIDTH - 8, content + 12);
      const left = ATLAS_WIDTH / 2 - content / 2;
      if (flag) {
        // Round 15: a white pill behind flag and name, like the shop map's district pins.
        const pillLeft = left - 6, pillWidth = content + 12, pillHeight = BADGE + 6;
        textWidths[index] = Math.min(ATLAS_WIDTH - 4, pillWidth + 8);
        ctx.save();
        ctx.shadowColor = 'rgba(87,65,100,.22)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
        ctx.beginPath(); ctx.roundRect(pillLeft, y - pillHeight / 2, pillWidth, pillHeight, pillHeight / 2);
        ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.fill();
        ctx.restore();
        const cx = left + BADGE / 2, inner = BADGE / 2 - BADGE_RING;
        ctx.save();
        ctx.shadowColor = 'rgba(87,65,100,.28)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
        ctx.beginPath(); ctx.arc(cx, y, BADGE / 2, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, y, inner, 0, Math.PI * 2); ctx.clip();
        // Cover-fit the 4:3 flag into the circle around its focus point.
        const naturalW = flag.naturalWidth || 640, naturalH = flag.naturalHeight || 480;
        const scale = Math.max(inner * 2 / naturalW, inner * 2 / naturalH);
        const w = naturalW * scale, h = naturalH * scale;
        const code = flags[index]!.split('/').pop()!.replace('.svg', '');
        const [fx, fy] = FLAG_FOCUS[code] ?? [.5, .5];
        const dx = Math.min(0, Math.max(inner * 2 - w, inner - fx * w)), dy = Math.min(0, Math.max(inner * 2 - h, inner - fy * h));
        ctx.drawImage(flag, cx - inner + dx, y - inner + dy, w, h);
        ctx.restore();
      }
      const x = left + (flag ? BADGE + FLAG_GAP : 0) + text / 2;
      if (!flag) {
        ctx.lineWidth = 7;
        ctx.strokeStyle = 'rgba(255,255,255,.92)';
        ctx.strokeText(label.name, x, y);
      }
      ctx.fillStyle = flagFor ? '#574164' : '#6f5a92';
      ctx.fillText(label.name, x, y);
    });
    texture.needsUpdate = true;
  }
  redraw();
  for (const url of new Set(flags.filter((flag): flag is string => Boolean(flag)))) {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => { if (disposed) return; flagImages.set(url, image); redraw(); writeUvs(); lastNames = ''; onUpdate?.(); };
    image.src = url;
  }
  const spots = nameSpots().map(list => list.map(spot => toWorld(spot.x, spot.y, .03)));
  let placement = DISTRICT_LABELS.map(() => 0);
  const namePositions = new Float32Array(DISTRICT_LABELS.length * 12);
  const nameUvs = new Float32Array(DISTRICT_LABELS.length * 8);
  const nameIndex: number[] = [];
  DISTRICT_LABELS.forEach((_, index) => {
    const b = index * 4;
    nameIndex.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  function writeUvs() {
    DISTRICT_LABELS.forEach((_, index) => {
      const half = textWidths[index] / 2 / ATLAS_WIDTH;
      const top = 1 - index * ATLAS_ROW / canvas.height, bottom = 1 - (index + 1) * ATLAS_ROW / canvas.height;
      nameUvs.set([.5 - half, bottom, .5 + half, bottom, .5 + half, top, .5 - half, top], index * 8);
    });
    nameGeometry.getAttribute('uv').needsUpdate = true;
  }
  const nameGeometry = new THREE.BufferGeometry();
  nameGeometry.setAttribute('position', new THREE.BufferAttribute(namePositions, 3).setUsage(THREE.DynamicDrawUsage));
  nameGeometry.setAttribute('uv', new THREE.BufferAttribute(nameUvs, 2));
  nameGeometry.setIndex(nameIndex);
  writeUvs();
  const names = new THREE.Mesh(nameGeometry, new THREE.MeshBasicMaterial({
    map: texture, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, opacity: .9,
  }));
  names.name = 'busan-district-names';
  // Round 15: above the course lines (8~11), so a name that has to sit on a line
  // reads as a tag on it; still under the landmark art (20) and course tags (21).
  names.renderOrder = 12;
  names.frustumCulled = false;

  object.add(names);
  object.userData = { drawCalls: 1, districts: DISTRICT_LABELS.length };

  let lastNames = '';
  const right = new THREE.Vector3(), up = new THREE.Vector3();
  function update(view: DistrictView) {
    const key = `${view.worldPerPixel.toFixed(5)}:${view.zoom.toFixed(2)}:${view.azimuth.toFixed(3)}:${view.polar.toFixed(3)}`;
    if (key === lastNames) return;
    lastNames = key;
    // Screen-right projected on the ground, and the ground direction pointing "up" on screen.
    right.set(Math.cos(view.azimuth), 0, -Math.sin(view.azimuth));
    up.set(right.z, 0, -right.x);
    const stretch = 1 / Math.max(Math.cos(view.polar), .55);
    DISTRICT_LABELS.forEach((label, index) => {
      const shown = view.zoom >= minZoomOf(label) && placement[index] >= 0;
      // The atlas font is 30px inside a 48px row; scale so the glyphs render at NAME_PX.
      const height = shown ? NAME_PX * ATLAS_ROW / 30 * view.worldPerPixel : 0;
      const width = height * textWidths[index] / ATLAS_ROW;
      const halfW = width / 2, halfH = height * stretch / 2;
      const center = spots[index][Math.max(0, placement[index])];
      const quad = [[-halfW, -halfH], [halfW, -halfH], [halfW, halfH], [-halfW, halfH]];
      quad.forEach(([dx, dy], cornerIndex) => {
        const p = index * 12 + cornerIndex * 3;
        namePositions[p] = center.x + right.x * dx + up.x * dy;
        namePositions[p + 1] = center.y;
        namePositions[p + 2] = center.z + right.z * dx + up.z * dy;
      });
    });
    nameGeometry.getAttribute('position').needsUpdate = true;
  }

  return {
    object,
    update,
    redraw() { redraw(); writeUvs(); lastNames = ''; },
    names: () => DISTRICT_LABELS.map((label, index) => ({
      spots: spots[index], minZoom: minZoomOf(label),
      width: textWidths[index] * NAME_PX / 30, height: NAME_PX + 4,
    })),
    setPlacement(next) {
      if (next.length === placement.length && next.every((spot, index) => spot === placement[index])) return;
      placement = next; lastNames = '';
    },
    dispose() {
      disposed = true;
      nameGeometry.dispose(); (names.material as THREE.Material).dispose(); texture.dispose();
    },
  };
}
