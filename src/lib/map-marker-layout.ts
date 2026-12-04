export type MarkerAnchor = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  priority: number;
};

export type MarkerPlacement = { id: string; x: number; y: number; compact: boolean };
export type MarkerReservedRect = { left: number; top: number; right: number; bottom: number };

const GAP = 4;
const DOT = 18;
const CELL = 48;
type Box = MarkerReservedRect & { seen: number };
type Point = { x: number; y: number };

/** Screen-space callouts, evaluated after the camera settles, never per animation frame.
 * x/y is the bottom-centre of the entire supplied marker footprint. Dense views
 * retain small clickable dots; if necessary, fewer full callouts are allocated.
 * Preserve up to three feasible full callouts even when every dot cannot fit,
 * so expanding a dense area still reveals readable landmark names.
 */
export function layoutMapMarkers(
  anchors: MarkerAnchor[],
  width: number,
  height: number,
  reserved: MarkerReservedRect[],
): MarkerPlacement[] {
  const bounds = { left: 8, top: 50, right: width - 8, bottom: height - 58 };
  if (!Number.isFinite(width) || !Number.isFinite(height) || bounds.right - bounds.left < DOT || bounds.bottom - bounds.top < DOT) return [];
  const sorted = anchors.filter(a => [a.x, a.y, a.width, a.height, a.priority].every(Number.isFinite) && a.width > 0 && a.height > 0)
    .slice().sort((a, b) => {
      const distanceA = (a.x - width / 2) ** 2 + (a.y - height / 2) ** 2;
      const distanceB = (b.x - width / 2) ** 2 + (b.y - height / 2) ** 2;
      return b.priority - a.priority || distanceA - distanceB || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    });
  const grids = new Map<string, Point[]>();
  const stride = Math.ceil(width / CELL) + 1;

  function candidates(w: number, h: number, step: number) {
    const key = `${w}:${h}:${step}`;
    const cached = grids.get(key);
    if (cached) return cached;
    const points: Point[] = [];
    const minX = bounds.left + w / 2, maxX = bounds.right - w / 2;
    const minY = bounds.top + h, maxY = bounds.bottom;
    if (minX <= maxX && minY <= maxY) {
      const xs: number[] = [], ys: number[] = [];
      for (let x = minX; x < maxX; x += step) xs.push(x);
      for (let y = minY; y < maxY; y += step) ys.push(y);
      xs.push(maxX); ys.push(maxY);
      for (const y of ys) for (const x of xs) points.push({ x, y });
    }
    grids.set(key, points);
    return points;
  }

  function attempt(fullLimit: number) {
    const cells = new Map<number, Box[]>();
    let query = 0;
    function add(rect: MarkerReservedRect) {
      const box: Box = { ...rect, seen: 0 };
      for (let row = Math.floor(box.top / CELL); row <= Math.floor(box.bottom / CELL); row++) {
        for (let col = Math.floor(box.left / CELL); col <= Math.floor(box.right / CELL); col++) {
          const key = row * stride + col;
          const values = cells.get(key);
          if (values) values.push(box); else cells.set(key, [box]);
        }
      }
    }
    function free(rect: MarkerReservedRect) {
      const stamp = ++query;
      for (let row = Math.floor((rect.top - GAP) / CELL); row <= Math.floor((rect.bottom + GAP) / CELL); row++) {
        for (let col = Math.floor((rect.left - GAP) / CELL); col <= Math.floor((rect.right + GAP) / CELL); col++) {
          const entries = cells.get(row * stride + col);
          if (!entries) continue;
          for (const box of entries) {
            if (box.seen === stamp) continue;
            box.seen = stamp;
            if (rect.left < box.right + GAP && rect.right + GAP > box.left && rect.top < box.bottom + GAP && rect.bottom + GAP > box.top) return false;
          }
        }
      }
      return true;
    }
    for (const rectangle of reserved) {
      const rect = { left: Math.max(0, rectangle.left), top: Math.max(0, rectangle.top), right: Math.min(width, rectangle.right), bottom: Math.min(height, rectangle.bottom) };
      if (Object.values(rect).every(Number.isFinite) && rect.left < rect.right && rect.top < rect.bottom) add(rect);
    }
    function find(anchor: MarkerAnchor, w: number, h: number, compact: boolean): Point | null {
      if (w > bounds.right - bounds.left || h > bounds.bottom - bounds.top) return null;
      const rect = (point: Point) => ({ left: point.x - w / 2, right: point.x + w / 2, top: point.y - h, bottom: point.y });
      const ideal = { x: Math.max(bounds.left + w / 2, Math.min(bounds.right - w / 2, anchor.x)), y: Math.max(bounds.top + h, Math.min(bounds.bottom, anchor.y)) };
      // Dots use a shared lattice first, avoiding fragmented space around callouts.
      if (!compact && free(rect(ideal))) return ideal;
      function nearest(step: number) {
        let best: Point | null = null, distance = Infinity;
        for (const point of candidates(w, h, step)) {
          const d = (point.x - anchor.x) ** 2 + (point.y - anchor.y) ** 2;
          if (d >= distance || !free(rect(point))) continue;
          best = point; distance = d;
        }
        return best;
      }
      return nearest(compact ? DOT + GAP : 12) || (compact ? nearest(6) : null);
    }
    let fullCount = 0;
    const placements: MarkerPlacement[] = [];
    for (const anchor of sorted) {
      let compact = fullCount >= fullLimit;
      let point = compact ? null : find(anchor, anchor.width, anchor.height, false);
      if (!point) { compact = true; point = find(anchor, DOT, DOT, true); }
      if (!point) continue;
      const w = compact ? DOT : anchor.width, h = compact ? DOT : anchor.height;
      add({ left: point.x - w / 2, right: point.x + w / 2, top: point.y - h, bottom: point.y });
      if (!compact) fullCount++;
      placements.push({ id: anchor.id, x: point.x, y: point.y, compact });
    }
    return { placements, fullCount };
  }

  let fullLimit = sorted.length;
  let result = attempt(fullLimit);
  const minimumFull = Math.min(3, result.fullCount);
  while (result.placements.length < sorted.length && fullLimit > minimumFull) {
    fullLimit = Math.max(minimumFull, Math.floor(Math.min(fullLimit, result.fullCount) * .6));
    result = attempt(fullLimit);
  }
  return result.placements;
}
