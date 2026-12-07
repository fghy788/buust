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

export type FeaturedLine = { id: string; letter: string; title: string; color: string; stops: Point[]; tag: Point;
  /** Round 14: the nation winning the course: its flag (image URL) and the course discount it has won. */
  leader?: { code: string; flag?: string; discount: number } };
export type FeaturedLayer = {
  object: THREE.Group;
  /** Keeps the name tags a constant size on screen (and, round 14, inside the screen's width). */
  update: (worldPerPixel: number, toScreen?: (position: THREE.Vector3) => { x: number; y: number }, width?: number, avoid?: ScreenBox[], keepOff?: ScreenBox[]) => void;
  /** Round 13: the course whose name tag is under a tap (screen px), if any. */
  tagAt: (x: number, y: number, toScreen: (position: THREE.Vector3) => { x: number; y: number }) => string | undefined;
  /** Round 14: your nation; round 17: the courses it wins glow pink (same length as the others). */
  setMine: (code: string) => void;
  /** Round 15: screen boxes of the tags and lines, so district name tags can keep clear of them. */
  blockers: (toScreen: (position: THREE.Vector3) => { x: number; y: number }) => Record<'tags' | 'lines', { left: number; top: number; right: number; bottom: number }[]>;
  dispose: () => void;
};
const TAG_PX = 22;
type ScreenBox = { left: number; top: number; right: number; bottom: number };
const TAG_SCALE = 3;

/**
 * Round 12: the featured courses as the only lines on the home map, each with a
 * name tag. Round 13: solid lines, one strong colour per course (like metro
 * lines) on a white casing with a soft shadow, so they stand out on any floor.
 */
export function createFeaturedLayer(lines: FeaturedLine[], onUpdate?: () => void, initialMine = ''): FeaturedLayer {
  const object = new THREE.Group();
  object.name = 'busan-featured-courses';
  const materials: THREE.Material[] = [], geometries: THREE.BufferGeometry[] = [], textures: THREE.Texture[] = [];
  const tags: { id: string; sprite: THREE.Sprite; canvas: HTMLCanvasElement; draw: () => void; pill: () => number; tall: number; shift: number; lift: number }[] = [];
  // Round 15: points along every line (about every 5 map units), for blockers().
  const trail: { point: THREE.Vector3; half: number }[] = [];
  let mine = initialMine, disposed = false;
  // Round 14: flag images for the tags, loaded once and shared.
  const flags = new Map<string, HTMLImageElement>();
  const flagFor = (src?: string) => {
    if (!src) return undefined;
    let image = flags.get(src);
    if (!image) {
      image = new Image();
      image.onload = () => { if (disposed) return; tags.forEach(tag => tag.draw()); onUpdate?.(); };
      image.src = src;
      flags.set(src, image);
    }
    return image.complete && image.naturalWidth ? image : undefined;
  };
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
    line.stops.forEach((stop, index) => {
      const next = line.stops[index + 1];
      const steps = next ? Math.max(1, Math.ceil(Math.hypot(next.x - stop.x, next.y - stop.y) / 5)) : 1;
      for (let k = 0; k < steps; k++) {
        const t = next ? k / steps : 0;
        // Stops are 15px rings; the line between them is about 10px wide.
        trail.push({ half: k ? 5.5 : 8, point: new THREE.Vector3(...(world({ x: stop.x + ((next?.x ?? stop.x) - stop.x) * t, y: stop.y + ((next?.y ?? stop.y) - stop.y) * t }, .07) as [number, number, number])) });
      }
    });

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
    const chipFont = `800 ${9.5 * scale}px Pretendard, -apple-system, "Apple SD Gothic Neo", sans-serif`;
    const context = canvas.getContext('2d')!;
    // Round 14: a chip after the name: the winning nation's flag and its course discount.
    // Round 17: on your own nation's course the tag keeps the same length (no "할인 중"
    // text pushing it over the art); the chip turns pink and the pill glows like a neon tube.
    const leader = line.leader;
    const chipText = leader ? `${leader.discount}%` : '';
    // Room around the pill for that glow (canvas px).
    const glow = 7 * scale;
    const flagW = 13 * scale, flagH = 9.75 * scale, chipH = height - pad * 2;
    const chipWidth = (text: string) => { context.font = chipFont; return text ? 5 * scale + flagW + 3.5 * scale + context.measureText(text).width + 6 * scale : 0; };
    const pillWidth = (text: string) => { const chip = chipWidth(text); context.font = font; return pad + badge + 5 * scale + context.measureText(line.title).width + (chip ? 6 * scale + chip + pad : 8 * scale); };
    // The canvas keeps one size (a resized texture cannot be re-uploaded): sized
    // for the longest chip, with slack for the font swap.
    canvas.width = Math.ceil(pillWidth(chipText) * 1.12 + rim * 2 + 4 + glow * 2);
    canvas.height = height + rim * 2 + 4 + glow * 2;
    let drawn = 0;
    const draw = () => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      const isMine = !!leader && leader.code === mine;
      const text = chipText;
      const pill = Math.min(canvas.width - 4 - rim * 2 - glow * 2, pillWidth(text));
      drawn = pill;
      context.font = font;
      const left = (canvas.width - pill) / 2, top = 1 + rim + glow;
      const r = height / 2;
      if (isMine) {
        // Neon halo: a soft pink glow outside the rim, then a thin bright ring.
        context.save();
        context.shadowColor = 'rgba(255,61,170,.9)'; context.shadowBlur = 6 * scale;
        context.lineWidth = 2.2 * scale; context.strokeStyle = '#ff7cc8';
        context.beginPath(); context.roundRect(left - rim, top - rim, pill + rim * 2, height + rim * 2, r + rim); context.stroke();
        context.stroke();
        context.restore();
      }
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
      if (text) {
        const chip = chipWidth(text), chipLeft = left + pill - pad - chip, chipTop = top + pad;
        context.fillStyle = isMine ? '#d23f8f' : '#f3ebf8';
        context.beginPath(); context.roundRect(chipLeft, chipTop, chip, chipH, chipH / 2); context.fill();
        const flagLeft = chipLeft + 5 * scale, flagTop = top + r - flagH / 2;
        const image = flagFor(leader?.flag);
        context.save();
        context.beginPath(); context.roundRect(flagLeft, flagTop, flagW, flagH, 1.5 * scale); context.clip();
        if (image) context.drawImage(image, flagLeft, flagTop, flagW, flagH);
        else { context.fillStyle = '#e4d8ee'; context.fillRect(flagLeft, flagTop, flagW, flagH); }
        context.restore();
        context.lineWidth = .6 * scale; context.strokeStyle = isMine ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.12)';
        context.beginPath(); context.roundRect(flagLeft, flagTop, flagW, flagH, 1.5 * scale); context.stroke();
        context.font = chipFont; context.fillStyle = isMine ? '#ffffff' : '#7a5a8c';
        context.fillText(text, flagLeft + flagW + 3.5 * scale, top + r + scale * .5);
      }
      texture.needsUpdate = true;
    };
    draw();
    tags.push({ id: line.id, sprite, canvas, draw, pill: () => drawn, tall: (height + rim * 2 + 4) / scale / 2, shift: 0, lift: 0 });
    materials.push(shadowMaterial, edgeMaterial, coreMaterial, dotMaterial, tagMaterial);
    geometries.push(shadowGeometry, edgeGeometry, coreGeometry, dotGeometry);
    textures.push(ringTexture, texture);
    object.add(shadow, edge, core, dots, sprite);
  }
  // Redraw the tags once Pretendard has loaded.
  void document.fonts?.load('700 34px Pretendard').then(() => { if (disposed) return; tags.forEach(tag => tag.draw()); onUpdate?.(); }).catch(() => undefined);
  return {
    object,
    update(worldPerPixel, toScreen, width, avoid = [], keepOff = []) {
      const placed: ScreenBox[] = [];
      const hits = (a: ScreenBox, b: ScreenBox, pad: number) => !(a.right < b.left - pad || a.left > b.right + pad || a.bottom < b.top - pad || a.top > b.bottom + pad);
      for (const tag of tags) {
        const { sprite, canvas } = tag;
        const tall = (canvas.height / canvas.width);
        const wide = canvas.width / TAG_SCALE * worldPerPixel;
        sprite.scale.set(wide, wide * tall, 1);
        // Round 14: a tag near the edge slides sideways (its anchor moves) so the whole pill shows.
        let shift = 0, lift = 0;
        if (toScreen && width) {
          const at = toScreen(sprite.position), half = tag.pill() / TAG_SCALE / 2, margin = 6;
          if (at.x - half < margin) shift = margin - (at.x - half);
          else if (at.x + half > width - margin) shift = width - margin - (at.x + half);
          // Round 16: a tag under a corner button (rotate, zoom) moves to the first spot clear of
          // the buttons, the tags placed before it and keepOff (the ticker).
          const halfTall = tag.tall;
          const boxAt = (dx: number, dy: number) => ({ left: at.x + dx - half, right: at.x + dx + half, top: at.y + dy - halfTall, bottom: at.y + dy + halfTall });
          const corner = avoid.find(box => hits(boxAt(shift, 0), box, 4));
          if (corner) {
            const side = corner.left + corner.right < width ? corner.right + margin + half - at.x : corner.left - margin - half - at.x;
            // Beside it; if another tag is there, just under or over that tag; else above or below the button.
            const neighbour = placed.find(other => hits(boxAt(side, 0), other, 2));
            const spots = [[side, 0], ...neighbour ? [[side, neighbour.bottom + 4 + halfTall - at.y], [side, neighbour.top - 4 - halfTall - at.y]] : [],
              [shift, corner.top - margin - halfTall - at.y], [shift, corner.bottom + margin + halfTall - at.y]];
            const free = spots.find(([dx, dy]) => {
              const box = boxAt(dx, dy);
              return box.left >= 0 && box.right <= width && box.top >= 0 && ![...avoid, ...keepOff, ...placed].some(other => hits(box, other, 2));
            });
            [shift, lift] = free ?? spots[0];
          }
          placed.push(boxAt(shift, lift));
        }
        tag.shift = shift;
        tag.lift = lift;
        sprite.center.set(.5 - shift / (canvas.width / TAG_SCALE), .5 + lift / (canvas.height / TAG_SCALE));
      }
    },
    tagAt(x, y, toScreen) {
      if (!object.visible) return undefined;
      // Last drawn is on top: check from the end.
      for (const { id, sprite, pill, tall, shift, lift } of [...tags].reverse()) {
        const at = toScreen(sprite.position);
        if (Math.abs(x - at.x - shift) <= pill() / TAG_SCALE / 2 + 4 && Math.abs(y - at.y - lift) <= tall + 6) return id;
      }
      return undefined;
    },
    blockers(toScreen) {
      if (!object.visible) return { tags: [], lines: [] };
      return {
        lines: trail.map(({ point, half }) => { const at = toScreen(point); return { left: at.x - half, right: at.x + half, top: at.y - half, bottom: at.y + half }; }),
        tags: tags.map(({ sprite, pill, tall, shift, lift }) => {
          const at = toScreen(sprite.position), half = pill() / TAG_SCALE / 2;
          return { left: at.x + shift - half - 3, right: at.x + shift + half + 3, top: at.y + lift - tall - 2, bottom: at.y + lift + tall + 2 };
        }),
      };
    },
    setMine(code) {
      if (code === mine || disposed) return;
      mine = code;
      tags.forEach(tag => tag.draw());
      onUpdate?.();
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
