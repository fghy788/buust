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
  /** Round 12: the land alone by default; true (?dots=1) adds round 11's dots and lines. */
  net?: boolean;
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
  // Round 12: no dots or lines; the featured courses are the only lines on the map.
  if (!options.net) { group.add(fillMesh); return group; }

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

/** Ground-hugging ribbon along stops (map units: half width, dash and gap; gap 0 = solid). */
function ribbonGeometry(stops: Point[], half: number, lift: number, dash = 0, gap = 0) {
  const positions: number[] = [];
  const step = dash ? 1.5 : 8;
  let walked = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    const from = stops[i], to = stops[i + 1];
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const side = { x: -(to.y - from.y) / length * half, y: (to.x - from.x) / length * half };
    const pieces = Math.max(2, Math.ceil(length / step));
    for (let j = 0; j < pieces; j++) {
      const a = j / pieces, b = (j + 1) / pieces;
      // Dashes run on across stops, so the pattern never restarts at a corner.
      if (dash && (walked + length * (a + b) / 2) % (dash + gap) > dash) continue;
      const p = { x: from.x + (to.x - from.x) * a, y: from.y + (to.y - from.y) * a };
      const q = { x: from.x + (to.x - from.x) * b, y: from.y + (to.y - from.y) * b };
      const pl = world({ x: p.x + side.x, y: p.y + side.y }, lift), pr = world({ x: p.x - side.x, y: p.y - side.y }, lift);
      const ql = world({ x: q.x + side.x, y: q.y + side.y }, lift), qr = world({ x: q.x - side.x, y: q.y - side.y }, lift);
      positions.push(...pl, ...pr, ...ql, ...pr, ...qr, ...ql);
    }
    walked += length;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

export type FeaturedLine = { id: string; letter: string; title: string; color: string; stops: Point[]; tag: Point };
export type FeaturedLayer = {
  object: THREE.Group;
  /** Keeps the name tags a constant size on screen. */
  update: (worldPerPixel: number) => void;
  /** Round 13: the course whose name tag is under a tap (screen px), if any. */
  tagAt: (x: number, y: number, toScreen: (position: THREE.Vector3) => { x: number; y: number }) => string | undefined;
  dispose: () => void;
};
const TAG_PX = 22;
const TAG_SCALE = 3;

/**
 * Round 12: the featured courses as the only lines on the home map, each with a
 * name tag. Round 13: solid lines, one strong colour per course (like metro
 * lines) on a white casing with a soft shadow, so they stand out on any floor.
 */
export function createFeaturedLayer(lines: FeaturedLine[], onUpdate?: () => void): FeaturedLayer {
  const object = new THREE.Group();
  object.name = 'busan-featured-courses';
  const materials: THREE.Material[] = [], geometries: THREE.BufferGeometry[] = [], textures: THREE.Texture[] = [];
  const tags: { id: string; sprite: THREE.Sprite; canvas: HTMLCanvasElement; draw: () => void }[] = [];
  const flat = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  for (const line of lines) {
    if (line.stops.length < 2) continue;
    const shadowMaterial = flat('#2d1f3d', .14), edgeMaterial = flat('#ffffff', 1), coreMaterial = flat(line.color, 1);
    const shadowGeometry = ribbonGeometry(line.stops, 8.4, .05), edgeGeometry = ribbonGeometry(line.stops, 6.2, .06), coreGeometry = ribbonGeometry(line.stops, 4, .07);
    const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial), edge = new THREE.Mesh(edgeGeometry, edgeMaterial), core = new THREE.Mesh(coreGeometry, coreMaterial);
    shadow.renderOrder = 8; edge.renderOrder = 9; core.renderOrder = 10;
    const ringTexture = ring(line.color);
    const dotGeometry = new THREE.BufferGeometry();
    dotGeometry.setAttribute('position', new THREE.Float32BufferAttribute(line.stops.flatMap(stop => world(stop, .08)), 3));
    const dotMaterial = new THREE.PointsMaterial({ size: 15, sizeAttenuation: false, map: ringTexture, transparent: true, alphaTest: .2, depthTest: false, depthWrite: false });
    const dots = new THREE.Points(dotGeometry, dotMaterial);
    dots.renderOrder = 11;

    // Name tag: the course's letter badge in its colour and the theme name on a white pill.
    const canvas = document.createElement('canvas');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace; texture.minFilter = THREE.LinearFilter; texture.generateMipmaps = false;
    const tagMaterial = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false });
    const sprite = new THREE.Sprite(tagMaterial);
    // Above the landmark art (20), so a name is never hidden.
    sprite.renderOrder = 21;
    sprite.position.set(...(world(line.tag, .12) as [number, number, number]));
    const scale = TAG_SCALE, height = TAG_PX * scale, badge = 16 * scale, pad = 3 * scale, rim = 1.6 * scale;
    const font = `750 ${11.5 * scale}px Pretendard, -apple-system, "Apple SD Gothic Neo", sans-serif`;
    const context = canvas.getContext('2d')!;
    context.font = font;
    // The canvas keeps one size (a resized texture cannot be re-uploaded); slack covers the font swap.
    canvas.width = Math.ceil((pad + badge + 5 * scale + context.measureText(line.title).width + 8 * scale) * 1.12 + rim * 2 + 4);
    canvas.height = height + rim * 2 + 4;
    const draw = () => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.font = font;
      const pill = Math.min(canvas.width - 4 - rim * 2, pad + badge + 5 * scale + context.measureText(line.title).width + 8 * scale);
      const left = (canvas.width - pill) / 2, top = 1 + rim;
      const r = height / 2;
      context.save();
      context.shadowColor = 'rgba(45,31,61,.28)'; context.shadowBlur = 6; context.shadowOffsetY = 1.5;
      context.fillStyle = '#ffffff';
      context.beginPath(); context.roundRect(left, top, pill, height, r); context.fill();
      context.restore();
      context.lineWidth = rim; context.strokeStyle = line.color;
      context.beginPath(); context.roundRect(left, top, pill, height, r); context.stroke();
      context.fillStyle = line.color;
      context.beginPath(); context.arc(left + pad + badge / 2, top + r, badge / 2, 0, Math.PI * 2); context.fill();
      context.textBaseline = 'middle';
      context.font = `800 ${10.5 * scale}px Pretendard, -apple-system, sans-serif`;
      context.textAlign = 'center'; context.fillStyle = '#ffffff';
      context.fillText(line.letter, left + pad + badge / 2, top + r + scale * .5);
      context.font = font; context.textAlign = 'left'; context.fillStyle = '#3f2c4c';
      context.fillText(line.title, left + pad + badge + 5 * scale, top + r + scale * .5);
      texture.needsUpdate = true;
    };
    draw();
    tags.push({ id: line.id, sprite, canvas, draw });
    materials.push(shadowMaterial, edgeMaterial, coreMaterial, dotMaterial, tagMaterial);
    geometries.push(shadowGeometry, edgeGeometry, coreGeometry, dotGeometry);
    textures.push(ringTexture, texture);
    object.add(shadow, edge, core, dots, sprite);
  }
  let disposed = false;
  // Redraw the tags once Pretendard has loaded.
  void document.fonts?.load('700 34px Pretendard').then(() => { if (disposed) return; tags.forEach(tag => tag.draw()); onUpdate?.(); }).catch(() => undefined);
  return {
    object,
    update(worldPerPixel) {
      for (const { sprite, canvas } of tags) {
        const tall = (canvas.height / canvas.width);
        const wide = canvas.width / TAG_SCALE * worldPerPixel;
        sprite.scale.set(wide, wide * tall, 1);
      }
    },
    tagAt(x, y, toScreen) {
      if (!object.visible) return undefined;
      // Last drawn is on top: check from the end.
      for (const { id, sprite, canvas } of [...tags].reverse()) {
        const at = toScreen(sprite.position);
        if (Math.abs(x - at.x) <= canvas.width / TAG_SCALE / 2 + 4 && Math.abs(y - at.y) <= canvas.height / TAG_SCALE / 2 + 6) return id;
      }
      return undefined;
    },
    dispose() {
      disposed = true;
      materials.forEach(material => material.dispose());
      geometries.forEach(geometry => geometry.dispose());
      textures.forEach(texture => texture.dispose());
    },
  };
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
