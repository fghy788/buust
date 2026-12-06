import { DISTRICT_LINES, ISLAND, MAINLAND } from './busan-geo';
import { DISTRICT_AREAS } from './busan-district-areas';

/** A horizontal run of one-unit grid cells on row `y`, covering x0 <= x < x1
 * (design coordinates). */
export type TerritoryRun = readonly [y: number, x0: number, x1: number];

const W = 600, H = 530;
const LAND = [MAINLAND, ISLAND].map(ring => ring.flatMap(point => [point[0], point[1]]));

/** Even-odd scanline fill at cell centres. */
function scanline(rings: readonly number[][], visit: (row: number, from: number, to: number) => void) {
  const xs: number[] = [];
  for (let row = 0; row < H; row++) {
    const y = row + .5;
    xs.length = 0;
    for (const ring of rings) for (let i = 0, n = ring.length; i < n; i += 2) {
      const j = (i + 2) % n, ay = ring[i + 1], by = ring[j + 1];
      if ((ay > y) !== (by > y)) xs.push(ring[i] + (y - ay) * (ring[j] - ring[i]) / (by - ay));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const from = Math.max(0, Math.ceil(xs[k] - .5)), to = Math.min(W, Math.ceil(xs[k + 1] - .5));
      if (to > from) visit(row, from, to);
    }
  }
}

let cached: Map<string, TerritoryRun[]> | null = null;

/**
 * District territories that cover all of the land. The warped KOSTAT districts
 * do not follow the stylised coastline, so land outside every district takes
 * the nearest district (straight-line distance, travelling over land without
 * crossing a drawn district border, so colours agree with the seams). Computed
 * once on a one-unit grid; renderers draw these runs first and the exact
 * district polygons on top, then clip to the coast.
 */
export function territoryRuns(): Map<string, TerritoryRun[]> {
  if (cached) return cached;
  const size = W * H;
  const land = new Uint8Array(size);
  scanline(LAND, (row, from, to) => land.fill(1, row * W + from, row * W + to));
  // Grow the land by two cells so coastal cells cut by the clip path are still coloured.
  for (let pass = 0; pass < 2; pass++) {
    const grown = land.slice();
    for (let c = 0; c < size; c++) {
      if (land[c]) continue;
      const x = c % W, y = (c - x) / W;
      if ((x > 0 && land[c - 1]) || (x < W - 1 && land[c + 1]) || (y > 0 && land[c - W]) || (y < H - 1 && land[c + W])) grown[c] = 1;
    }
    land.set(grown);
  }
  // District borders as a 4-connected wall of cells, which 8-way spreading cannot cross.
  const wall = new Uint8Array(size);
  const mark = (x: number, y: number) => { if (x >= 0 && y >= 0 && x < W && y < H) wall[y * W + x] = 1; };
  for (const line of DISTRICT_LINES) {
    let px = Math.floor(line[0]), py = Math.floor(line[1]);
    mark(px, py);
    for (let i = 2; i < line.length; i += 2) {
      const ax = line[i - 2], ay = line[i - 1], bx = line[i], by = line[i + 1];
      const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 4));
      for (let k = 1; k <= steps; k++) {
        const x = Math.floor(ax + (bx - ax) * k / steps), y = Math.floor(ay + (by - ay) * k / steps);
        if (x === px && y === py) continue;
        if (x !== px && y !== py) mark(x, py);
        mark(x, y); px = x; py = y;
      }
    }
  }
  const label = new Int16Array(size).fill(-1);
  const seedX = new Float32Array(size), seedY = new Float32Array(size), dist = new Float32Array(size).fill(Infinity);
  let queue: number[] = [];
  DISTRICT_AREAS.forEach((area, index) => scanline([area.ring], (row, from, to) => {
    for (let c = row * W + from, end = row * W + to; c < end; c++) {
      if (!land[c]) continue;
      label[c] = index; seedX[c] = c % W; seedY[c] = row; dist[c] = 0;
      if (!wall[c]) queue.push(c);
    }
  }));
  // Breadth-first spread that carries each cell's nearest seed, so borders
  // between two spreading districts follow true distance rather than grid steps.
  const spread = (blocked: (cell: number) => boolean) => {
    for (let head = 0; head < queue.length; head++) {
      const c = queue[head], x = c % W, y = (c - x) / W;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const n = ny * W + nx;
        if (!land[n] || blocked(n)) continue;
        const d = (nx - seedX[c]) ** 2 + (ny - seedY[c]) ** 2;
        if (d >= dist[n]) continue;
        dist[n] = d; label[n] = label[c]; seedX[n] = seedX[c]; seedY[n] = seedY[c];
        queue.push(n);
      }
    }
  };
  spread(cell => wall[cell] === 1);
  // Then the border cells themselves, and any pocket no district reached inside
  // its walls, from their nearest coloured neighbour.
  const settled = label.map(id => id >= 0 ? 1 : 0);
  queue = [];
  for (let c = 0; c < size; c++) if (settled[c]) queue.push(c);
  spread(cell => settled[cell] === 1);
  const runs = new Map<string, TerritoryRun[]>(DISTRICT_AREAS.map(area => [area.name, []]));
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const id = label[y * W + x];
      let end = x + 1;
      while (end < W && label[y * W + end] === id) end++;
      if (id >= 0) runs.get(DISTRICT_AREAS[id].name)!.push([y, x, end]);
      x = end;
    }
  }
  cached = runs;
  return runs;
}

/** SVG path for a district's runs (design units). */
export function territoryRunPath(runs: readonly TerritoryRun[]) {
  let path = '';
  for (const [y, x0, x1] of runs) path += `M${x0} ${y}h${x1 - x0}v1h${x0 - x1}z`;
  return path;
}
