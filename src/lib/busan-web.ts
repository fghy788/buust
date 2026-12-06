import * as THREE from 'three';
import { terrainHeight } from './busan-terrain';

/**
 * Round 10 preview (?floor=web): the wireframe becomes the game board.
 * Dots are real places, lines join neighbouring places, and a triangle whose
 * corners your nation holds is your land. The more corners of Busan your
 * travellers reach, the more dots join up and the wider the land grows.
 */
export type WebPlace = { x: number; y: number; owner: string };
export type WebOptions = {
  mine: string;
  /** 'mine': only your nation's web is coloured. 'all': every nation's. */
  mode: 'mine' | 'all';
  colorFor: (code: string) => string;
  mineColor: string;
  mineLine: string;
};

type Point = { x: number; y: number };
type Circle = { a: number; b: number; c: number; cx: number; cy: number; r2: number };

/** Delaunay triangulation (Bowyer-Watson). Fine for a few hundred places. */
export function delaunay(points: Point[]): [number, number, number][] {
  const n = points.length;
  if (n < 3) return [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of points) { minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y); }
  const span = Math.max(maxX - minX, maxY - minY) * 20, mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
  // A tiny fixed nudge keeps exactly collinear places from breaking the circles.
  const all = [...points.map((p, i) => ({ x: p.x + (i % 7) * 1e-4, y: p.y + (i % 5) * 1e-4 })), { x: mx - span, y: my - span }, { x: mx, y: my + span }, { x: mx + span, y: my - span }];
  const circle = (a: number, b: number, c: number): Circle => {
    const A = all[a], B = all[b], C = all[c];
    const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
    const a2 = A.x * A.x + A.y * A.y, b2 = B.x * B.x + B.y * B.y, c2 = C.x * C.x + C.y * C.y;
    const cx = (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / d;
    const cy = (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / d;
    return { a, b, c, cx, cy, r2: (A.x - cx) ** 2 + (A.y - cy) ** 2 };
  };
  let triangles: Circle[] = [circle(n, n + 1, n + 2)];
  for (let i = 0; i < n; i++) {
    const p = all[i];
    const keep: Circle[] = [];
    const edges = new Map<string, [number, number]>();
    for (const t of triangles) {
      if ((p.x - t.cx) ** 2 + (p.y - t.cy) ** 2 >= t.r2) { keep.push(t); continue; }
      for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) {
        const key = u < v ? `${u},${v}` : `${v},${u}`;
        if (edges.has(key)) edges.delete(key); else edges.set(key, [u, v]);
      }
    }
    triangles = keep;
    for (const [u, v] of edges.values()) triangles.push(circle(u, v, i));
  }
  return triangles.filter(t => t.a < n && t.b < n && t.c < n).map(t => [t.a, t.b, t.c]);
}

const longest = (points: Point[], [a, b, c]: [number, number, number]) =>
  Math.max(Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y), Math.hypot(points[b].x - points[c].x, points[b].y - points[c].y), Math.hypot(points[c].x - points[a].x, points[c].y - points[a].y));

const world = (p: Point, lift: number) => [(p.x - 300) / 60, terrainHeight(p.x, p.y) + lift, (p.y - 285) / 60];

function dot() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ffffff';
  context.beginPath(); context.arc(32, 32, 28, 0, Math.PI * 2); context.fill();
  return new THREE.CanvasTexture(canvas);
}

export function createPlaceWeb(places: WebPlace[], options: WebOptions): THREE.Group {
  const group = new THREE.Group();
  group.name = 'busan-place-web';
  // De-duplicate places sitting on the same spot.
  const seen = new Set<string>();
  const nodes = places.filter(p => { const key = `${Math.round(p.x)}:${Math.round(p.y)}`; if (seen.has(key)) return false; seen.add(key); return true; });
  const board = delaunay(nodes).filter(t => longest(nodes, t) <= 62);

  const fills: number[] = [], fillColors: number[] = [];
  const lines: number[] = [], lineColors: number[] = [];
  const tint = new THREE.Color();
  const triangle = (points: Point[], [a, b, c]: [number, number, number], color: string) => {
    tint.set(color);
    for (const i of [a, c, b]) { fills.push(...world(points[i], .03)); fillColors.push(tint.r, tint.g, tint.b); }
  };
  const edge = (from: Point, to: Point, color: string) => {
    tint.set(color);
    lines.push(...world(from, .04), ...world(to, .04));
    lineColors.push(tint.r, tint.g, tint.b, tint.r, tint.g, tint.b);
  };

  // The whole board: faint white lines between neighbouring places.
  const drawn = new Set<string>();
  for (const [a, b, c] of board) for (const [u, v] of [[a, b], [b, c], [c, a]]) {
    const key = u < v ? `${u},${v}` : `${v},${u}`;
    if (drawn.has(key)) continue;
    drawn.add(key);
    edge(nodes[u], nodes[v], '#ffffff');
  }
  const boardLines = lines.length;

  const owned = (code: string) => {
    // A nation's land: triangles between the places it holds, short spans only.
    const own = nodes.filter(p => p.owner === code);
    return { own, triangles: delaunay(own).filter(t => longest(own, t) <= 78) };
  };
  const codes = options.mode === 'mine' ? [options.mine] : [...new Set(nodes.map(p => p.owner))];
  for (const code of codes) {
    const { own, triangles } = owned(code);
    const fill = code === options.mine ? options.mineColor : options.colorFor(code);
    const line = code === options.mine ? options.mineLine : options.colorFor(code);
    for (const t of triangles) {
      triangle(own, t, fill);
      edge(own[t[0]], own[t[1]], line); edge(own[t[1]], own[t[2]], line); edge(own[t[2]], own[t[0]], line);
    }
  }

  const fillGeometry = new THREE.BufferGeometry();
  fillGeometry.setAttribute('position', new THREE.Float32BufferAttribute(fills, 3));
  fillGeometry.setAttribute('color', new THREE.Float32BufferAttribute(fillColors, 3));
  const fillMesh = new THREE.Mesh(fillGeometry, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: options.mode === 'mine' ? .72 : .4, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  fillMesh.renderOrder = 4;

  const boardGeometry = new THREE.BufferGeometry();
  boardGeometry.setAttribute('position', new THREE.Float32BufferAttribute(lines.slice(0, boardLines), 3));
  const boardMesh = new THREE.LineSegments(boardGeometry, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .3, depthTest: false, depthWrite: false }));
  boardMesh.renderOrder = 5;

  const ownGeometry = new THREE.BufferGeometry();
  ownGeometry.setAttribute('position', new THREE.Float32BufferAttribute(lines.slice(boardLines), 3));
  ownGeometry.setAttribute('color', new THREE.Float32BufferAttribute(lineColors.slice(boardLines), 3));
  const ownMesh = new THREE.LineSegments(ownGeometry, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .95, depthTest: false, depthWrite: false }));
  ownMesh.renderOrder = 6;

  // Dots: every place on the board. Coloured ones (yours, or every nation's on
  // 'all') are larger; the rest are small white points.
  const dotLayer = (picked: WebPlace[], size: number, colour: (p: WebPlace) => string, order: number) => {
    const positions: number[] = [], colours: number[] = [];
    for (const p of picked) { positions.push(...world(p, .05)); tint.set(colour(p)); colours.push(tint.r, tint.g, tint.b); }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({ size, sizeAttenuation: false, map: dot(), vertexColors: true, transparent: true, alphaTest: .2, depthTest: false, depthWrite: false }));
    points.renderOrder = order;
    return points;
  };
  const coloured = (p: WebPlace) => options.mode === 'all' || p.owner === options.mine;
  const plain = dotLayer(nodes.filter(p => !coloured(p)), 5, () => '#ffffff', 7);
  const marked = dotLayer(nodes.filter(coloured), 9, p => p.owner === options.mine ? options.mineLine : options.colorFor(p.owner), 8);

  group.add(fillMesh, boardMesh, ownMesh, plain, marked);
  return group;
}

function ring(fill: string) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ffffff';
  context.beginPath(); context.arc(32, 32, 30, 0, Math.PI * 2); context.fill();
  context.fillStyle = fill;
  context.beginPath(); context.arc(32, 32, 21, 0, Math.PI * 2); context.fill();
  return new THREE.CanvasTexture(canvas);
}

/**
 * Round 11: a recommended route drawn over the web, stop to stop, as a ribbon
 * that follows the ground (white edge, deep pink core) with ringed stop dots.
 */
export function createRoutePath(stops: Point[], color = '#c2337f'): THREE.Group {
  const group = new THREE.Group();
  group.name = 'busan-route-path';
  if (stops.length < 2) return group;
  const ribbon = (width: number, lift: number) => {
    const positions: number[] = [];
    for (let i = 0; i < stops.length - 1; i++) {
      const from = stops[i], to = stops[i + 1];
      const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
      // Sideways in map units (60 per world unit), split so the ribbon hugs the hills.
      const side = { x: -(to.y - from.y) / length * width * 30, y: (to.x - from.x) / length * width * 30 };
      const pieces = Math.max(2, Math.ceil(length / 8));
      for (let j = 0; j < pieces; j++) {
        const a = j / pieces, b = (j + 1) / pieces;
        const p = { x: from.x + (to.x - from.x) * a, y: from.y + (to.y - from.y) * a };
        const q = { x: from.x + (to.x - from.x) * b, y: from.y + (to.y - from.y) * b };
        const pl = world({ x: p.x + side.x, y: p.y + side.y }, lift), pr = world({ x: p.x - side.x, y: p.y - side.y }, lift);
        const ql = world({ x: q.x + side.x, y: q.y + side.y }, lift), qr = world({ x: q.x - side.x, y: q.y - side.y }, lift);
        positions.push(...pl, ...pr, ...ql, ...pr, ...qr, ...ql);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    return geometry;
  };
  const edge = new THREE.Mesh(ribbon(.11, .06), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  edge.renderOrder = 9;
  const core = new THREE.Mesh(ribbon(.055, .07), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .95, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  core.renderOrder = 10;
  const positions = stops.flatMap(stop => world(stop, .08));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const dots = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 15, sizeAttenuation: false, map: ring(color), transparent: true, alphaTest: .2, depthTest: false, depthWrite: false }));
  dots.renderOrder = 11;
  group.add(edge, core, dots);
  return group;
}
