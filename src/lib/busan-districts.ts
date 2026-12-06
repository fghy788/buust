import * as THREE from 'three';
import { DISTRICT_LABELS } from './busan-geo';
import { terrainHeight } from './busan-terrain';

export type DistrictView = { worldPerPixel: number; zoom: number; azimuth: number; polar: number };
export type DistrictLayer = {
  object: THREE.Group;
  /** Keeps names at a constant screen size and facing the camera. */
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
const NAME_PX = 11;
/** The overview shows only landmarks and territory colours; names join when zooming in. */
const NAME_MIN_ZOOM = 1.6;
const minZoomOf = (label: { minZoom: number }) => Math.max(label.minZoom, NAME_MIN_ZOOM);
const ATLAS_WIDTH = 256, ATLAS_ROW = 48;

/**
 * District names as ground-aligned quads sharing one small atlas (one draw call).
 * Borders and territory colours are painted into the terrain texture instead.
 */
export function createDistrictLayer(): DistrictLayer {
  const object = new THREE.Group();
  object.name = 'busan-districts';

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

  object.add(names);
  object.userData = { drawCalls: 1, districts: DISTRICT_LABELS.length };

  let lastNames = '';
  let hidden = new Set<number>();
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
      const shown = view.zoom >= minZoomOf(label) && !hidden.has(index);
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
      anchor: anchors[index], minZoom: minZoomOf(label),
      width: textWidths[index] * NAME_PX / 30, height: NAME_PX + 4,
    })),
    setHidden(next) {
      if (next.size === hidden.size && [...next].every(index => hidden.has(index))) return;
      hidden = next; lastNames = '';
    },
    dispose() {
      nameGeometry.dispose(); (names.material as THREE.Material).dispose(); texture.dispose();
    },
  };
}
