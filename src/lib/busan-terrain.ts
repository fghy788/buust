import * as THREE from 'three';

type Point = readonly [number, number];
type Face = [number, number, number];
type SurfaceTriangle = {
  points: [Point, Point, Point];
  heights: [number, number, number];
  minX: number; maxX: number; minY: number; maxY: number;
};

// The same illustrative outline as the original SVG. These are design
// coordinates, not GIS boundaries or real elevation measurements.
const MAINLAND: Point[] = [
  [85, 4], [315, 0], [365, 41], [422, 30], [447, 67], [495, 65],
  [523, 106], [561, 122], [568, 172], [542, 195], [552, 227],
  [509, 249], [502, 285], [465, 295], [454, 325], [420, 333],
  [405, 362], [360, 353], [344, 379], [306, 374], [294, 413],
  [263, 433], [250, 459], [215, 455], [197, 486], [172, 479],
  [155, 516], [116, 507], [91, 476], [78, 427], [45, 386],
  [58, 340], [31, 282], [48, 220], [28, 158], [49, 111], [40, 68],
];
const ISLAND: Point[] = [[289, 444], [333, 439], [373, 461], [369, 498], [333, 525], [294, 496], [283, 471]];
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

/** Seven draw calls, no textures, shaders, listeners, animation, or shadow maps.
 * Each invocation owns fresh GPU resources. The caller can traverse the returned
 * group and dispose each geometry/material; the module retains only CPU points.
 */
export function createBusanTerrain(): THREE.Group {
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

  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(topGeometry), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .48, depthWrite: false }));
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

  group.add(sea, grid, bottom, walls, top, wire, shoreline);
  group.userData = {
    illustrative: true,
    drawCalls: 7,
    terrainTriangles: triangles.length,
    totalTriangles: triangles.length + wallPositions.length / 9 + bottomPositions.length / 9 + 2,
  };
  return group;
}
