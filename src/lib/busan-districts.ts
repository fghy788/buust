import * as THREE from 'three';
import { DISTRICT_LABELS, DISTRICT_LINES } from './busan-geo';
import { terrainHeight } from './busan-terrain';

export type DistrictView = { worldPerPixel: number; zoom: number; azimuth: number; polar: number };
export type DistrictLayer = {
  object: THREE.Group;
  /** Keeps lines and names at a constant screen size and facing the camera. */
  update: (view: DistrictView) => void;
  /** Redraw the name atlas once web fonts are ready. */
  redraw: () => void;
  /** District name anchors with their approximate on-screen glyph size. */
  names: () => { anchor: THREE.Vector3; minZoom: number; width: number; height: number }[];
  /** Hide names that would sit under landmark art or labels. */
  setHidden: (hidden: Set<number>) => void;
  dispose: () => void;
};

const toWorld = (x: number, y: number, lift: number) => new THREE.Vector3((x - 300) / 60, terrainHeight(x, y) + lift, (y - 285) / 60);
const HALO_PX = 4.2, CORE_PX = 1.7, NAME_PX = 12;
const HALO = new THREE.Color('#ffffff'), CORE = new THREE.Color('#8a68c9');
const ATLAS_WIDTH = 256, ATLAS_ROW = 48;

/**
 * District borders as two draped ribbons (white halo + violet core) in one mesh,
 * and district names as ground-aligned quads sharing one small atlas.
 * Two draw calls in total. Widths are rewritten only when the zoom changes.
 */
export function createDistrictLayer(): DistrictLayer {
  const object = new THREE.Group();
  object.name = 'busan-districts';

  // Densify so each straight piece follows the triangulated surface closely.
  const segments: [THREE.Vector3, THREE.Vector3][] = [];
  for (const line of DISTRICT_LINES) {
    for (let i = 0; i + 3 < line.length; i += 2) {
      const ax = line[i], ay = line[i + 1], bx = line[i + 2], by = line[i + 3];
      const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 3));
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps, t1 = (s + 1) / steps;
        segments.push([
          toWorld(ax + (bx - ax) * t0, ay + (by - ay) * t0, .016),
          toWorld(ax + (bx - ax) * t1, ay + (by - ay) * t1, .016),
        ]);
      }
    }
  }
  // Per segment and layer: 4 vertices; halo layer first so the core paints on top.
  const vertexCount = segments.length * 8;
  const linePositions = new Float32Array(vertexCount * 3);
  const lineColors = new Float32Array(vertexCount * 3);
  const lineIndex: number[] = [];
  for (let layer = 0; layer < 2; layer++) {
    const color = layer === 0 ? HALO : CORE;
    for (let s = 0; s < segments.length; s++) {
      const base = (layer * segments.length + s) * 4;
      for (let v = 0; v < 4; v++) lineColors.set([color.r, color.g, color.b], (base + v) * 3);
      lineIndex.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3).setUsage(THREE.DynamicDrawUsage));
  lineGeometry.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));
  lineGeometry.setIndex(lineIndex);
  const lines = new THREE.Mesh(lineGeometry, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: .92, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  lines.name = 'busan-district-borders';
  lines.renderOrder = 4;
  lines.frustumCulled = false;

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
      textWidths[index] = Math.min(ATLAS_WIDTH - 8, ctx.measureText(label.name).width + 12);
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(255,255,255,.92)';
      ctx.strokeText(label.name, ATLAS_WIDTH / 2, y);
      ctx.fillStyle = '#6f5a92';
      ctx.fillText(label.name, ATLAS_WIDTH / 2, y);
    });
    texture.needsUpdate = true;
  }
  redraw();
  const anchors = DISTRICT_LABELS.map(label => toWorld(label.x, label.y, .03));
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
  names.renderOrder = 5;
  names.frustumCulled = false;

  object.add(lines, names);
  object.userData = { drawCalls: 2, districts: DISTRICT_LABELS.length };

  let lastWidth = -1, lastNames = '';
  let hidden = new Set<number>();
  const right = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), corner = new THREE.Vector3();
  function update(view: DistrictView) {
    // Ribbon width only depends on zoom; skip work when it barely changed.
    if (Math.abs(view.worldPerPixel - lastWidth) > lastWidth * .01) {
      lastWidth = view.worldPerPixel;
      for (let layer = 0; layer < 2; layer++) {
        const half = (layer === 0 ? HALO_PX : CORE_PX) * view.worldPerPixel / 2;
        for (let s = 0; s < segments.length; s++) {
          const [a, b] = segments[s];
          side.set(-(b.z - a.z), 0, b.x - a.x).normalize().multiplyScalar(half);
          // Extend each piece by half a width so neighbouring pieces overlap at joints.
          const along = corner.subVectors(b, a).setY(0).normalize().multiplyScalar(half);
          const o = (layer * segments.length + s) * 12;
          linePositions[o] = a.x - along.x + side.x; linePositions[o + 1] = a.y; linePositions[o + 2] = a.z - along.z + side.z;
          linePositions[o + 3] = a.x - along.x - side.x; linePositions[o + 4] = a.y; linePositions[o + 5] = a.z - along.z - side.z;
          linePositions[o + 6] = b.x + along.x - side.x; linePositions[o + 7] = b.y; linePositions[o + 8] = b.z + along.z - side.z;
          linePositions[o + 9] = b.x + along.x + side.x; linePositions[o + 10] = b.y; linePositions[o + 11] = b.z + along.z + side.z;
        }
      }
      lineGeometry.getAttribute('position').needsUpdate = true;
      lineGeometry.computeBoundingSphere();
    }
    const key = `${view.worldPerPixel.toFixed(5)}:${view.zoom.toFixed(2)}:${view.azimuth.toFixed(3)}:${view.polar.toFixed(3)}`;
    if (key === lastNames) return;
    lastNames = key;
    // Screen-right projected on the ground, and the ground direction pointing "up" on screen.
    right.set(Math.cos(view.azimuth), 0, -Math.sin(view.azimuth));
    up.set(right.z, 0, -right.x);
    const stretch = 1 / Math.max(Math.cos(view.polar), .55);
    DISTRICT_LABELS.forEach((label, index) => {
      const shown = view.zoom >= label.minZoom && !hidden.has(index);
      // The atlas font is 30px inside a 48px row; scale so the glyphs render at NAME_PX.
      const height = shown ? NAME_PX * ATLAS_ROW / 30 * view.worldPerPixel : 0;
      const width = height * textWidths[index] / ATLAS_ROW;
      const halfW = width / 2, halfH = height * stretch / 2;
      const center = anchors[index];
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
      anchor: anchors[index], minZoom: label.minZoom,
      width: textWidths[index] * NAME_PX / 30, height: NAME_PX + 4,
    })),
    setHidden(next) {
      if (next.size === hidden.size && [...next].every(index => hidden.has(index))) return;
      hidden = next; lastNames = '';
    },
    dispose() {
      lineGeometry.dispose(); (lines.material as THREE.Material).dispose();
      nameGeometry.dispose(); (names.material as THREE.Material).dispose(); texture.dispose();
    },
  };
}
