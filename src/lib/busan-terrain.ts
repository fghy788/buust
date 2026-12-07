import * as THREE from 'three';
import { DISTRICT_LABELS, DISTRICT_LINES, ISLAND, MAINLAND } from './busan-geo';
import { DISTRICT_AREAS } from './busan-district-areas';
import { territoryRuns } from './busan-territory';

type Point = readonly [number, number];
type Face = [number, number, number];
type SurfaceTriangle = {
  points: [Point, Point, Point];
  heights: [number, number, number];
  minX: number; maxX: number; minY: number; maxY: number;
};

const RINGS = [MAINLAND, ISLAND];
const LAND_BASE = 0.012;
const COAST_HEIGHT = 0.12;
const GRID_STEP = 28;
const MAGENTA = new THREE.Color('#e891cd');
const CYAN = new THREE.Color('#85d2e9');
const LAVENDER = new THREE.Color('#b4a8e7');
const PEARL = new THREE.Color('#f0e7f8');

function cross(a: Point, b: Point, c: Point) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function contains(x: number, y: number, ring: Point[]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function coastDistance(x: number, y: number, ring: Point[]) {
  let squared = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = THREE.MathUtils.clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
    squared = Math.min(squared, (x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2);
  }
  return Math.sqrt(squared);
}

function mountainHeight(x: number, y: number, ring: Point[]) {
  const hill = (cx: number, cy: number, rx: number, ry: number, height: number) =>
    height * Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
  const mountains = hill(145, 125, 74, 94, .63) + hill(280, 220, 87, 98, .48)
    + hill(425, 110, 100, 78, .35) + hill(127, 410, 61, 82, .29)
    + hill(329, 477, 39, 38, .2);
  const inland = THREE.MathUtils.smoothstep(coastDistance(x, y, ring), 0, 35);
  return THREE.MathUtils.clamp(COAST_HEIGHT + mountains * inland, .08, .8);
}

function regionColor(x: number, y: number) {
  const east = THREE.MathUtils.smoothstep(x, 285, 500);
  const south = THREE.MathUtils.smoothstep(y, 210, 445) * (1 - east * .88);
  return LAVENDER.clone().lerp(MAGENTA, south).lerp(CYAN, east).lerp(PEARL, .08);
}

function ccw(face: Face, points: Point[]): Face {
  return cross(points[face[0]], points[face[1]], points[face[2]]) >= 0 ? face : [face[0], face[2], face[1]];
}

// Improve the initial triangulation without changing any coastline edges.
// A flip is allowed only across the interior of a convex pair of triangles.
function improveFaces(points: Point[], input: number[][]): Face[] {
  const faces = input.map(face => ccw(face as Face, points));
  for (let pass = 0; pass < 12; pass++) {
    const edges = new Map<string, { a: number; b: number; faces: number[] }>();
    faces.forEach((face, index) => {
      for (let edge = 0; edge < 3; edge++) {
        const a = Math.min(face[edge], face[(edge + 1) % 3]), b = Math.max(face[edge], face[(edge + 1) % 3]);
        const key = `${a}:${b}`;
        const existing = edges.get(key);
        if (existing) existing.faces.push(index); else edges.set(key, { a, b, faces: [index] });
      }
    });
    let changed = false;
    for (const { a, b, faces: adjacent } of edges.values()) {
      if (adjacent.length !== 2) continue;
      const first = faces[adjacent[0]], second = faces[adjacent[1]];
      if (!first.includes(a) || !first.includes(b) || !second.includes(a) || !second.includes(b)) continue;
      const c = first.find(vertex => vertex !== a && vertex !== b)!;
      const d = second.find(vertex => vertex !== a && vertex !== b)!;
      const pa = points[a], pb = points[b], pc = points[c], pd = points[d];
      if (cross(pc, pd, pa) * cross(pc, pd, pb) >= -1e-7) continue;
      const ax = pa[0] - pd[0], ay = pa[1] - pd[1];
      const bx = pb[0] - pd[0], by = pb[1] - pd[1];
      const cx = pc[0] - pd[0], cy = pc[1] - pd[1];
      const determinant = (ax * ax + ay * ay) * (bx * cy - by * cx)
        - (bx * bx + by * by) * (ax * cy - ay * cx)
        + (cx * cx + cy * cy) * (ax * by - ay * bx);
      if (determinant * Math.sign(cross(pa, pb, pc)) <= 1e-6) continue;
      faces[adjacent[0]] = ccw([c, d, a], points);
      faces[adjacent[1]] = ccw([d, c, b], points);
      changed = true;
    }
    if (!changed) break;
  }
  return faces;
}

let cachedSurface: SurfaceTriangle[] | undefined;

function surfaceTriangles() {
  if (cachedSurface) return cachedSurface;
  const triangles: SurfaceTriangle[] = [];
  for (const ring of RINGS) {
    const interior: Point[] = [];
    for (let row = 0, y = 14; y < 525; row++, y += GRID_STEP) {
      for (let col = 0, x = 14; x < 570; col++, x += GRID_STEP) {
        const px = x + Math.sin(row * 1.71 + col * .92) * 5;
        const py = y + Math.cos(col * 1.37 + row * .83) * 5;
        if (contains(px, py, ring) && coastDistance(px, py, ring) > 10) interior.push([px, py]);
      }
    }
    const contour = ring.map(([x, y]) => new THREE.Vector2(x, y));
    // Three's bundled Earcut treats a one-point hole as an interior Steiner
    // vertex; this fills the whole contour, with no rectangular land patches.
    const steiner = interior.map(([x, y]) => [new THREE.Vector2(x, y)]);
    const points = [...ring, ...interior];
    const faces = improveFaces(points, THREE.ShapeUtils.triangulateShape(contour, steiner));
    for (const face of faces) {
      const vertices = face.map(index => points[index]) as [Point, Point, Point];
      if (Math.abs(cross(...vertices)) < 1e-7) continue;
      triangles.push({
        points: vertices,
        heights: vertices.map(([x, y]) => mountainHeight(x, y, ring)) as [number, number, number],
        minX: Math.min(...vertices.map(p => p[0])), maxX: Math.max(...vertices.map(p => p[0])),
        minY: Math.min(...vertices.map(p => p[1])), maxY: Math.max(...vertices.map(p => p[1])),
      });
    }
  }
  cachedSurface = triangles;
  return triangles;
}

/** Height of the actual triangulated surface. Sea and off-map points are zero. */
export function terrainHeight(x: number, y: number): number {
  const point: Point = [x, y];
  for (const triangle of surfaceTriangles()) {
    if (x < triangle.minX - 1e-6 || x > triangle.maxX + 1e-6 || y < triangle.minY - 1e-6 || y > triangle.maxY + 1e-6) continue;
    const [a, b, c] = triangle.points;
    const area = cross(a, b, c);
    const wa = cross(point, b, c) / area, wb = cross(a, point, c) / area, wc = 1 - wa - wb;
    if (wa >= -1e-7 && wb >= -1e-7 && wc >= -1e-7) {
      return wa * triangle.heights[0] + wb * triangle.heights[1] + wc * triangle.heights[2];
    }
  }
  return 0;
}

/** Shared conversion for the terrain and existing illustration landmark anchors. */
export function mapPosition(x: number, y: number): THREE.Vector3 {
  return new THREE.Vector3((x - 300) / 60, terrainHeight(x, y), (y - 285) / 60);
}

function position(point: Point, height: number): [number, number, number] {
  return [(point[0] - 300) / 60, height, (point[1] - 285) / 60];
}

function geometry(positions: number[], colors?: number[], normals = true) {
  const result = new THREE.BufferGeometry();
  result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (colors) result.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  if (normals) result.computeVertexNormals();
  result.computeBoundingSphere();
  return result;
}

/** flag: image URL of the leading nation's flag, used by the 'flag' floor.
 * mine: the district belongs to the traveller's own nation ('soft' and 'kyro'
 * floors mark its territory). */
export type DistrictTint = { color: string; accent?: string; flag?: string; mine?: boolean };
/** How nation colours sit on the ground: solid sticker (round 2), a light wash,
 * a wash that deepens toward each border, soft glows under each landmark, the
 * leading nation's actual flag painted over each district (round 4), KYRO's
 * look: one saturated team colour per nation with a bold outline around its
 * whole territory, your own nation in glowing yellow (round 5), or the app's
 * pastel tone: one flat pastel per nation, a single white line where two
 * nations meet, your own nation rimmed with a pink line (round 6). */
// Round 7 previews keep the original lavender diorama: 'none' paints no
// territory, 'mine' paints only your own nation.
export type FloorStyle = 'soft' | 'kyro' | 'flag' | 'solid' | 'wash' | 'edge' | 'glow' | 'none' | 'mine' | 'web' | 'web-all' | 'wire-mine' | 'wire-all';
export const FLOOR_STYLES: readonly FloorStyle[] = ['soft', 'kyro', 'flag', 'solid', 'wash', 'edge', 'glow', 'none', 'mine', 'web', 'web-all', 'wire-mine', 'wire-all'];
export type LandmarkGlow = { x: number; y: number; color: string; accent?: string };
/** flagOpacity: how strongly the flags cover the land (0-1).
 * mesh: draw the white wireframe over the land (default true).
 * onUpdate: called after the flag images load and the texture is repainted. */
export type TerritoryOptions = { style?: FloorStyle; glows?: LandmarkGlow[]; flagOpacity?: number; mesh?: boolean; onUpdate?: () => void };
const TEXTURE_SCALE = 2048 / 600;
const rgba = (hex: string, alpha: number) => {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgba(${value >> 16 & 255},${value >> 8 & 255},${value & 255},${alpha})`;
};

/** Paints district territories once: pastel fills clipped to the coastline and
 * soft white seams. Returns null when 2D canvas is unavailable. */
function territoryTexture(tint: (district: string) => DistrictTint | undefined, { style = 'solid', glows = [], flagOpacity = .8, onUpdate }: TerritoryOptions = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048; canvas.height = Math.round(530 * TEXTURE_SCALE);
  const fills = document.createElement('canvas');
  fills.width = canvas.width; fills.height = canvas.height;
  const ctx = canvas.getContext('2d'), fill = fills.getContext('2d');
  if (!ctx || !fill) return null;
  const S = TEXTURE_SCALE;
  const ringPath = (target: CanvasRenderingContext2D, flat: number[]) => {
    target.moveTo(flat[0] * S, flat[1] * S);
    for (let i = 2; i < flat.length; i += 2) target.lineTo(flat[i] * S, flat[i + 1] * S);
    target.closePath();
  };
  // Two-colour flags (태극, green-gold) as fine diagonal stripes, so one district
  // never reads as two and KR stays distinct from all-red JP.
  const stripes = new Map<string, CanvasPattern | string>();
  const paint = (target: CanvasRenderingContext2D, colors: DistrictTint) => {
    if (!colors.accent) return colors.color;
    const key = `${colors.color}${colors.accent}`;
    if (!stripes.has(key)) {
      const tile = document.createElement('canvas'), period = Math.round(10 * S);
      tile.width = period; tile.height = 1;
      const tileContext = tile.getContext('2d');
      let pattern: CanvasPattern | null = null;
      if (tileContext) {
        tileContext.fillStyle = colors.color; tileContext.fillRect(0, 0, period, 1);
        tileContext.fillStyle = colors.accent; tileContext.fillRect(0, 0, period / 2, 1);
        pattern = target.createPattern(tile, 'repeat');
        pattern?.setTransform(new DOMMatrix().rotate(45));
      }
      stripes.set(key, pattern ?? colors.color);
    }
    return stripes.get(key)!;
  };
  // Land clip: the warped districts do not follow the stylised coast exactly.
  fill.beginPath();
  for (const ring of RINGS) ringPath(fill, ring.flatMap(point => [point[0], point[1]]));
  fill.clip();
  const areas = DISTRICT_AREAS.map(area => ({ area, colors: tint(area.name) })).filter(item => item.colors);
  // Nearest-district cells cover land the warped districts miss (edges snapped to
  // whole pixels so neighbours meet without hairlines); exact polygons go on top.
  const runs = territoryRuns();
  for (const { area, colors } of areas) {
    fill.beginPath();
    for (const [y, x0, x1] of runs.get(area.name) ?? []) {
      const left = Math.round(x0 * S), top = Math.round(y * S);
      fill.rect(left, top, Math.round(x1 * S) - left, Math.round((y + 1) * S) - top);
    }
    fill.fillStyle = paint(fill, colors!); fill.fill();
  }
  for (const { area, colors } of areas) { fill.beginPath(); ringPath(fill, area.ring); fill.fillStyle = paint(fill, colors!); fill.fill(); }
  const strokeLines = (target: CanvasRenderingContext2D) => {
    for (const line of DISTRICT_LINES) {
      target.beginPath(); target.moveTo(line[0] * S, line[1] * S);
      for (let i = 2; i < line.length; i += 2) target.lineTo(line[i] * S, line[i + 1] * S);
      target.stroke();
    }
  };
  // The bare land is lavender, so plain transparency turns pastels muddy. Lighter
  // styles mix the colours toward white instead and let the land's light and
  // wireframe show through.
  const pale = (amount: number) => {
    const copy = document.createElement('canvas');
    copy.width = canvas.width; copy.height = canvas.height;
    const target = copy.getContext('2d');
    if (!target) return fills;
    target.drawImage(fills, 0, 0);
    target.globalCompositeOperation = 'source-atop';
    target.fillStyle = `rgba(255,255,255,${amount})`; target.fillRect(0, 0, copy.width, copy.height);
    return copy;
  };
  if (style === 'mine') {
    // Only your own nation's districts carry colour; the rest stays bare land.
    ctx.globalAlpha = .45; ctx.drawImage(pale(1), 0, 0);
    ctx.globalAlpha = .85; ctx.drawImage(fills, 0, 0);
  } else if (style === 'soft') {
    // Round 6: one flat pastel per nation. A thin white base first so the
    // lavender land does not grey the pastels; the land's relief still shades them.
    ctx.globalAlpha = .4; ctx.drawImage(pale(1), 0, 0);
    ctx.globalAlpha = .9; ctx.drawImage(fills, 0, 0);
  } else if (style === 'kyro') {
    // KYRO: the team colour, see-through so the land's relief still shows. The
    // land under it is lavender, so a thin white base first keeps the colours
    // clean (yellow would turn khaki), and your own nation gets a second coat.
    ctx.globalAlpha = .32; ctx.drawImage(pale(1), 0, 0);
    ctx.globalAlpha = .6; ctx.drawImage(fills, 0, 0);
    ctx.save(); ctx.globalAlpha = .45; ctx.beginPath();
    for (const ring of RINGS) ringPath(ctx, ring.flatMap(point => [point[0], point[1]]));
    ctx.clip();
    for (const { area, colors } of areas) {
      if (!colors?.mine) continue;
      ctx.fillStyle = colors.color; ctx.beginPath();
      for (const [y, x0, x1] of runs.get(area.name) ?? []) {
        const left = Math.round(x0 * S), top = Math.round(y * S);
        ctx.rect(left, top, Math.round(x1 * S) - left, Math.round((y + 1) * S) - top);
      }
      ctx.fill(); ctx.beginPath(); ringPath(ctx, area.ring); ctx.fill();
    }
    ctx.restore(); ctx.globalAlpha = 1;
    paintOutlines(ctx, canvas, areas, runs, ringPath, 'team');
  } else if (style === 'solid') {
    ctx.globalAlpha = .8; ctx.drawImage(fills, 0, 0);
  } else if (style === 'wash' || style === 'flag') {
    // The flag floor starts as the light wash and is repainted once the flags load.
    ctx.globalAlpha = .74; ctx.drawImage(pale(.42), 0, 0);
  } else if (style === 'edge') {
    // Pale wash inside, deepening toward every border and the coast: stacked
    // translucent strokes give the gradient without canvas filters.
    ctx.globalAlpha = .72; ctx.drawImage(pale(.6), 0, 0); ctx.globalAlpha = 1;
    const band = document.createElement('canvas');
    band.width = canvas.width; band.height = canvas.height;
    const edge = band.getContext('2d');
    if (edge) {
      edge.lineJoin = edge.lineCap = 'round';
      for (const [width, alpha] of [[30, .16], [21, .2], [13, .26], [6, .32]] as const) {
        edge.lineWidth = width * S; edge.strokeStyle = `rgba(0,0,0,${alpha})`;
        strokeLines(edge);
        for (const ring of RINGS) { edge.beginPath(); ringPath(edge, ring.flatMap(point => [point[0], point[1]])); edge.stroke(); }
      }
      edge.globalCompositeOperation = 'source-in';
      edge.drawImage(fills, 0, 0);
      ctx.drawImage(band, 0, 0);
    }
  } else {
    // Very pale districts, then a pool of the occupying nation's colour under each landmark.
    ctx.globalAlpha = .72; ctx.drawImage(pale(.72), 0, 0); ctx.globalAlpha = 1;
    ctx.save();
    ctx.beginPath();
    for (const ring of RINGS) ringPath(ctx, ring.flatMap(point => [point[0], point[1]]));
    ctx.clip();
    for (const glow of glows) {
      const x = glow.x * S, y = glow.y * S, radius = 44 * S;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, rgba(glow.color, .85));
      gradient.addColorStop(.5, rgba(glow.accent ?? glow.color, .45));
      gradient.addColorStop(1, rgba(glow.accent ?? glow.color, 0));
      ctx.fillStyle = gradient; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // Seams: a soft white glow with a crisp core, painted on the ground itself.
  const seams = () => {
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.save();
    ctx.beginPath();
    for (const ring of RINGS) ringPath(ctx, ring.flatMap(point => [point[0], point[1]]));
    ctx.clip();
    // Lighter styles get a quieter seam so the borders do not look cut out.
    // KYRO and the pastel floor outline whole territories, so district seams
    // inside one nation are faint.
    const seamStrength = style === 'solid' || style === 'flag' ? 1 : .7;
    const layers: readonly (readonly [number, number])[] = style === 'kyro' ? [[2.6, .42]]
      : style === 'soft' ? [[2.4, .34]]
      : [[16, .16 * seamStrength], [8, .34 * seamStrength], [3.2, .95 * seamStrength]];
    for (const [width, alpha] of layers) {
      ctx.lineWidth = width; ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
      strokeLines(ctx);
    }
    ctx.restore();
  };
  // Bare-land previews keep the original look: no district lines across it.
  if (style !== 'mine') seams();
  // The pastel floor's only strong line: white, where two nations meet.
  if (style === 'soft' || style === 'mine') paintOutlines(ctx, canvas, areas, runs, ringPath, 'white');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (style === 'flag') paintFlags(ctx, canvas, areas, runs, ringPath, flagOpacity, () => {
    seams(); texture.needsUpdate = true; onUpdate?.();
  });
  return texture;
}

/** Territory outline: a band just inside the edge of each nation's whole
 * territory (its districts merged), so a nation reads as one shape. The band is
 * the territory mask minus the mask shrunk by the band width.
 * 'team' (KYRO, round 5): bold band in the team colour; yours wider, glowing yellow.
 * 'white' (round 6): thin white band, so neighbours meet at one white line;
 * yours carries a crisp pink line (the app's accent) inside a wider white rim. */
function paintOutlines(
  ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement,
  areas: { area: { name: string; ring: number[] }; colors: DistrictTint | undefined }[],
  runs: ReturnType<typeof territoryRuns>,
  ringPath: (target: CanvasRenderingContext2D, flat: number[]) => void,
  look: 'team' | 'white',
) {
  const S = TEXTURE_SCALE;
  const make = () => {
    const layer = document.createElement('canvas');
    layer.width = canvas.width; layer.height = canvas.height;
    return { layer, context: layer.getContext('2d') };
  };
  const { layer: mask, context: maskContext } = make();
  const { layer: shrunk, context: shrunkContext } = make();
  if (!maskContext || !shrunkContext) return;
  const land = new Path2D();
  for (const ring of RINGS) {
    land.moveTo(ring[0][0] * S, ring[0][1] * S);
    for (const point of ring.slice(1)) land.lineTo(point[0] * S, point[1] * S);
    land.closePath();
  }
  const groups = new Map<string, { mine: boolean; names: { name: string; ring: number[] }[] }>();
  for (const { area, colors } of areas) {
    if (!colors) continue;
    const group = groups.get(colors.color) ?? { mine: Boolean(colors.mine), names: [] };
    group.names.push(area); groups.set(colors.color, group);
  }
  /** Leaves `mask` holding the group's band of `width` design units in `fill`. */
  const band = (names: { name: string; ring: number[] }[], width: number, fill: string) => {
    maskContext.globalCompositeOperation = 'source-over';
    maskContext.clearRect(0, 0, mask.width, mask.height);
    maskContext.save(); maskContext.clip(land); maskContext.fillStyle = '#000';
    for (const area of names) {
      maskContext.beginPath();
      for (const [y, x0, x1] of runs.get(area.name) ?? []) {
        const left = Math.round(x0 * S), top = Math.round(y * S);
        maskContext.rect(left, top, Math.round(x1 * S) - left, Math.round((y + 1) * S) - top);
      }
      maskContext.fill();
      maskContext.beginPath(); ringPath(maskContext, area.ring); maskContext.fill();
    }
    maskContext.restore();
    // Shrink: keep only pixels whose neighbours in 16 directions are all inside.
    shrunkContext.globalCompositeOperation = 'source-over';
    shrunkContext.clearRect(0, 0, shrunk.width, shrunk.height);
    shrunkContext.drawImage(mask, 0, 0);
    shrunkContext.globalCompositeOperation = 'destination-in';
    for (let step = 0; step < 16; step++) {
      const angle = step / 16 * Math.PI * 2;
      shrunkContext.drawImage(mask, Math.cos(angle) * width * S, Math.sin(angle) * width * S);
    }
    // Band = mask minus shrunk mask, in the given colour.
    maskContext.globalCompositeOperation = 'destination-out';
    maskContext.drawImage(shrunk, 0, 0);
    maskContext.globalCompositeOperation = 'source-in';
    maskContext.fillStyle = fill; maskContext.fillRect(0, 0, mask.width, mask.height);
  };
  // Your nation last, so its rim sits on top of the neighbours' bands.
  for (const [color, group] of [...groups].sort((a, b) => Number(a[1].mine) - Number(b[1].mine))) {
    if (look === 'white') {
      band(group.names, group.mine ? 2.6 : 1.3, '#ffffff');
      ctx.save();
      if (group.mine) { ctx.shadowColor = 'rgba(226,102,186,.55)'; ctx.shadowBlur = 3 * S; }
      ctx.globalAlpha = group.mine ? 1 : .9; ctx.drawImage(mask, 0, 0);
      ctx.restore();
      if (group.mine) { band(group.names, 1.1, '#e26aba'); ctx.globalAlpha = .95; ctx.drawImage(mask, 0, 0); ctx.globalAlpha = 1; }
      continue;
    }
    band(group.names, group.mine ? 4.6 : 3.2, color);
    ctx.save();
    if (group.mine) { ctx.shadowColor = 'rgba(255,214,10,.95)'; ctx.shadowBlur = 9 * S; }
    ctx.globalAlpha = .96; ctx.drawImage(mask, 0, 0);
    if (group.mine) { ctx.shadowBlur = 0; ctx.globalAlpha = .5; ctx.drawImage(mask, 0, 0); }
    ctx.restore();
  }
}

/** The land-grab floor: each district shows its leading nation's real flag,
 * cover-fitted around the district's name anchor and clipped to the district,
 * so the map reads like territory taken by each country. Images load once;
 * the wash stays if any flag fails to load. */
function paintFlags(
  ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement,
  areas: { area: { name: string; ring: number[] }; colors: DistrictTint | undefined }[],
  runs: ReturnType<typeof territoryRuns>,
  ringPath: (target: CanvasRenderingContext2D, flat: number[]) => void,
  opacity: number, done: () => void,
) {
  const urls = [...new Set(areas.map(item => item.colors?.flag).filter((url): url is string => Boolean(url)))];
  if (!urls.length) return;
  const images = new Map<string, HTMLImageElement>();
  let pending = urls.length, failed = false;
  const finish = () => {
    if (--pending || failed) return;
    const S = TEXTURE_SCALE;
    const mask = document.createElement('canvas');
    mask.width = canvas.width; mask.height = canvas.height;
    const layer = mask.getContext('2d');
    if (!layer) return;
    const land = new Path2D();
    for (const ring of RINGS) {
      land.moveTo(ring[0][0] * S, ring[0][1] * S);
      for (const point of ring.slice(1)) land.lineTo(point[0] * S, point[1] * S);
      land.closePath();
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const { area, colors } of areas) {
      const image = colors?.flag ? images.get(colors.flag) : undefined;
      if (!image) continue;
      const cells = runs.get(area.name) ?? [];
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const [y, x0, x1] of cells) { minX = Math.min(minX, x0); maxX = Math.max(maxX, x1); minY = Math.min(minY, y); maxY = Math.max(maxY, y + 1); }
      for (let i = 0; i < area.ring.length; i += 2) {
        minX = Math.min(minX, area.ring[i]); maxX = Math.max(maxX, area.ring[i]);
        minY = Math.min(minY, area.ring[i + 1]); maxY = Math.max(maxY, area.ring[i + 1]);
      }
      // Centre the flag's emblem on the district's name, then cover the whole district.
      const anchor = DISTRICT_LABELS.find(label => label.name === area.name);
      const cx = anchor?.x ?? (minX + maxX) / 2, cy = anchor?.y ?? (minY + maxY) / 2;
      const aspect = image.naturalWidth / image.naturalHeight || 4 / 3;
      const width = Math.max(2 * Math.max(cx - minX, maxX - cx), 2 * Math.max(cy - minY, maxY - cy) * aspect);
      const height = width / aspect;
      // District mask (grid cells plus exact polygon, inside the coast), flag drawn into it.
      layer.globalCompositeOperation = 'source-over';
      layer.clearRect(0, 0, mask.width, mask.height);
      layer.save(); layer.clip(land);
      layer.fillStyle = '#000';
      layer.beginPath();
      for (const [y, x0, x1] of cells) {
        const left = Math.round(x0 * S), top = Math.round(y * S);
        layer.rect(left, top, Math.round(x1 * S) - left, Math.round((y + 1) * S) - top);
      }
      layer.fill();
      layer.beginPath(); ringPath(layer, area.ring); layer.fill();
      layer.restore();
      layer.globalCompositeOperation = 'source-in';
      layer.drawImage(image, (cx - width / 2) * S, (cy - height / 2) * S, width * S, height * S);
      ctx.globalAlpha = opacity; ctx.drawImage(mask, 0, 0); ctx.globalAlpha = 1;
    }
    done();
  };
  for (const url of urls) {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => { images.set(url, image); finish(); };
    image.onerror = () => { failed = true; finish(); };
    image.src = url;
  }
}

/** Eight draw calls, one canvas texture, no shaders, listeners, animation, or
 * shadow maps. Each invocation owns fresh GPU resources. The caller can traverse
 * the returned group and dispose each geometry/material (and texture).
 */
export function createBusanTerrain(tint?: (district: string) => DistrictTint | undefined, options: TerritoryOptions = {}): THREE.Group {
  const group = new THREE.Group();
  group.name = 'busan-illustrative-terrain';
  const triangles = surfaceTriangles();
  const topPositions: number[] = [], topColors: number[] = [];
  for (const triangle of triangles) {
    const x = triangle.points.reduce((sum, p) => sum + p[0], 0) / 3;
    const y = triangle.points.reduce((sum, p) => sum + p[1], 0) / 3;
    const color = regionColor(x, y).multiplyScalar(.97 + Math.sin(x * .13 + y * .11) * .035);
    // SVG x/y becomes world x/z; reverse winding so the normal points up.
    for (const index of [0, 2, 1]) {
      topPositions.push(...position(triangle.points[index], triangle.heights[index]));
      topColors.push(color.r, color.g, color.b);
    }
  }
  const topGeometry = geometry(topPositions, topColors);
  const top = new THREE.Mesh(topGeometry, new THREE.MeshLambertMaterial({ vertexColors: true }));
  top.name = 'busan-colored-land';

  const wallPositions: number[] = [], wallColors: number[] = [], bottomPositions: number[] = [], coastPositions: number[] = [];
  for (const ring of RINGS) {
    for (let index = 0; index < ring.length; index++) {
      const a = ring[index], b = ring[(index + 1) % ring.length];
      const aTop = position(a, COAST_HEIGHT), bTop = position(b, COAST_HEIGHT);
      const aBottom = position(a, LAND_BASE), bBottom = position(b, LAND_BASE);
      wallPositions.push(...aTop, ...bTop, ...bBottom, ...aTop, ...bBottom, ...aBottom);
      const upper = regionColor((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).multiplyScalar(.88);
      const lower = upper.clone().lerp(new THREE.Color('#949bc4'), .48);
      for (const color of [upper, upper, lower, upper, lower, lower]) wallColors.push(color.r, color.g, color.b);
      coastPositions.push(...position(a, COAST_HEIGHT + .012), ...position(b, COAST_HEIGHT + .012));
    }
    const faces = THREE.ShapeUtils.triangulateShape(ring.map(([x, y]) => new THREE.Vector2(x, y)), []);
    for (const face of faces) for (const index of ccw(face as Face, ring)) bottomPositions.push(...position(ring[index], LAND_BASE));
  }
  const walls = new THREE.Mesh(geometry(wallPositions, wallColors), new THREE.MeshLambertMaterial({ vertexColors: true }));
  walls.name = 'busan-coastal-edge';
  const bottom = new THREE.Mesh(geometry(bottomPositions), new THREE.MeshBasicMaterial({ color: '#b7bddc' }));
  bottom.name = 'busan-island-base';

  // Territory overlay shares the land surface; UVs map design x/y onto the texture.
  const texture = tint ? territoryTexture(tint, options) : null;
  let territory: THREE.Mesh | null = null;
  if (texture) {
    const uvs: number[] = [];
    for (let i = 0; i < topPositions.length; i += 3) {
      uvs.push((topPositions[i] * 60 + 300) / 600, 1 - (topPositions[i + 2] * 60 + 285) / 530);
    }
    const territoryGeometry = topGeometry.clone();
    territoryGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    territory = new THREE.Mesh(territoryGeometry, new THREE.MeshLambertMaterial({
      map: texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      // A little self-light keeps the pastel nation colours clear on shaded faces.
      // Lighter styles keep less self-light so the land's own shading shows through.
      emissive: '#ffffff', emissiveMap: texture, emissiveIntensity: (options.style ?? 'solid') === 'solid' ? .32 : options.style === 'kyro' || options.style === 'soft' || options.style === 'mine' ? .3 : options.style === 'flag' ? .22 : .12,
    }));
    territory.name = 'busan-district-territory';
    territory.renderOrder = 1;
  }

  // The white wireframe is the map's signature look; on the pastel floor it
  // stays as a faint facet texture under the one white border line.
  const wireOpacity = !texture ? .48 : options.style === 'mine' ? .4 : options.style === 'kyro' ? .06 : options.style === 'soft' ? .16 : .2;
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(topGeometry), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: wireOpacity, depthWrite: false }));
  wire.name = 'busan-white-wireframe';
  wire.position.y = .005;
  wire.renderOrder = 2;
  const shoreline = new THREE.LineSegments(geometry(coastPositions, undefined, false), new THREE.LineBasicMaterial({ color: '#fff9ff', transparent: true, opacity: .94, depthWrite: false }));
  shoreline.name = 'busan-coast-outline';
  shoreline.renderOrder = 3;

  const seaGeometry = new THREE.PlaneGeometry(18, 18);
  seaGeometry.rotateX(-Math.PI / 2);
  const seaColors = ['#e8f0f8', '#dcecf5', '#b7deeb', '#c9e6ef'].flatMap(hex => {
    const color = new THREE.Color(hex);
    return [color.r, color.g, color.b];
  });
  seaGeometry.setAttribute('color', new THREE.Float32BufferAttribute(seaColors, 3));
  const sea = new THREE.Mesh(seaGeometry, new THREE.MeshBasicMaterial({ vertexColors: true }));
  sea.name = 'busan-cyan-sea';
  const gridPositions: number[] = [];
  for (let line = -18; line <= 18; line++) {
    const offset = line * .5;
    gridPositions.push(-9, .003, offset, 9, .003, offset, offset, .003, -9, offset, .003, 9);
  }
  const grid = new THREE.LineSegments(geometry(gridPositions, undefined, false), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .32, depthWrite: false }));
  grid.name = 'busan-sea-grid';
  grid.renderOrder = 1;

  group.add(sea, grid, bottom, walls, top, shoreline);
  if (options.mesh !== false) group.add(wire);
  else { wire.geometry.dispose(); wire.material.dispose(); }
  if (territory) group.add(territory);
  group.userData = {
    illustrative: true,
    drawCalls: (territory ? 8 : 7) - (options.mesh === false ? 1 : 0),
    terrainTriangles: triangles.length,
    totalTriangles: triangles.length + wallPositions.length / 9 + bottomPositions.length / 9 + 2,
  };
  return group;
}
