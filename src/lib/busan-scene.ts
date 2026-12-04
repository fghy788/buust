import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createBusanTerrain, mapPosition } from './busan-terrain';
import type { Place } from './types';
import { layoutMapMarkers, type MarkerAnchor } from './map-marker-layout';
import { isFeaturedMapPlace } from './map-places';

type Marker = { place: Place; element: HTMLButtonElement; position: THREE.Vector3; line: SVGLineElement; featured: boolean };
export type BusanScene = {
  setMarkers: (markers: {place: Place; element: HTMLButtonElement}[]) => void;
  zoom: (direction: 1 | -1) => void;
  rotate: (direction: 1 | -1) => void;
  reset: () => void;
  dispose: () => void;
};

// Camera interaction stays outside React. Only active gestures and damping request frames.
export function createBusanScene(host: HTMLDivElement, compass: HTMLElement | null, onLost: () => void): BusanScene {
  const renderer = new THREE.WebGLRenderer({alpha: true, antialias: true, powerPreference: 'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0xffffff, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.prepend(renderer.domElement);
  const leaders = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  leaders.classList.add('orbit-marker-leaders');
  leaders.setAttribute('aria-hidden', 'true');
  host.insertBefore(leaders, host.querySelector('.orbit-landmarks'));
  const scene = new THREE.Scene();
  const terrain = createBusanTerrain();
  scene.add(terrain);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc4b5e2, .9));
  const sunlight = new THREE.DirectionalLight(0xffffff, 1.1);
  sunlight.position.set(-4, 10, 5);
  scene.add(sunlight);
  const camera = new THREE.OrthographicCamera(-5, 5, 7, -7, .1, 70);
  camera.position.set(0, 10.5, 7.2);
  const controls = new OrbitControls(camera, host);
  controls.target.set(0, .15, 0);
  controls.enableDamping = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.dampingFactor = .13;
  controls.rotateSpeed = .48;
  controls.panSpeed = .65;
  controls.zoomSpeed = .65;
  controls.minZoom = .8;
  controls.maxZoom = 12;
  controls.zoomToCursor = true;
  controls.minPolarAngle = .12;
  controls.maxPolarAngle = Math.PI / 2.55;
  controls.screenSpacePanning = false;
  controls.cursor.copy(controls.target);
  controls.maxTargetRadius = 7;
  controls.update();
  controls.saveState();

  let width = 1, height = 1, frame = 0, disposed = false, visible = true, rendering = false;
  let markers: Marker[] = [];
  let rendered = 0;
  let interacting = false, layoutReady = true, settleTimer = 0;
  const projected = new THREE.Vector3();
  const north = new THREE.Vector3();
  const center = new THREE.Vector3();

  function render() {
    frame = 0;
    if (disposed || !visible || document.hidden) return;
    rendering = true;
    const moved = controls.update();
    rendering = false;
    renderer.render(scene, camera);
    const detail = camera.zoom >= 1.6;
    const arrange = detail && layoutReady && !interacting;
    host.dataset.detail = String(detail);
    host.dataset.layout = detail ? (arrange ? 'settled' : 'moving') : 'overview';
    const anchors: MarkerAnchor[] = [];
    const screenPositions = new Map<string, {x:number;y:number}>();
    let visibleMarkers = 0;
    leaders.style.visibility = arrange ? 'visible' : 'hidden';
    for (const marker of markers) {
      projected.copy(marker.position).project(camera);
      const x = (projected.x + 1) * width / 2, y = (1 - projected.y) * height / 2;
      const inFrame = projected.z > -1 && projected.z < 1 && x >= 4 && x <= width - 4 && y >= 50 && y <= height - 55;
      marker.element.classList.remove('is-compact');
      marker.element.style.visibility = inFrame ? 'visible' : 'hidden';
      marker.line.style.display = 'none';
      if (!inFrame) continue;
      visibleMarkers++;
      const scale = detail || !marker.featured ? 1 : .76;
      marker.element.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) translate(-50%,-100%) scale(${scale})`;
      marker.element.style.zIndex = String((marker.featured ? 100 : 20) + Math.round((1 - projected.z) * 30));
      if (arrange) {
        anchors.push({id:marker.place.id,x,y,width:112,height:marker.featured?76:36,priority:marker.element.classList.contains('is-selected')?3:marker.featured?2:1});
        screenPositions.set(marker.place.id,{x,y});
      }
    }
    if (arrange) {
      const placements = new Map(layoutMapMarkers(anchors,width,height,[
        {left:width-63,top:0,right:width,bottom:66},
        {left:width-60,top:height-171,right:width,bottom:height-48},
        {left:8,top:height-94,right:93,bottom:height-48},
      ]).map(placement=>[placement.id,placement]));
      visibleMarkers = placements.size;
      for (const marker of markers) {
        const placement = placements.get(marker.place.id), origin=screenPositions.get(marker.place.id);
        if (!placement || !origin) {marker.element.style.visibility='hidden';continue;}
        marker.element.classList.toggle('is-compact',placement.compact);
        marker.element.style.transform=`translate3d(${placement.x.toFixed(2)}px,${placement.y.toFixed(2)}px,0) translate(-50%,-100%)`;
        if (Math.hypot(placement.x-origin.x,placement.y-origin.y)>5) {
          marker.line.setAttribute('x1',String(origin.x));marker.line.setAttribute('y1',String(origin.y));
          marker.line.setAttribute('x2',String(placement.x));marker.line.setAttribute('y2',String(placement.y-3));
          marker.line.style.display='';
        }
      }
    }
    if (compass) {
      center.copy(controls.target).project(camera);
      north.copy(controls.target); north.z -= 1; north.project(camera);
      const angle = Math.atan2((north.x - center.x) * width, (north.y - center.y) * height);
      compass.style.transform = `rotate(${angle}rad)`;
    }
    host.dataset.frames = String(++rendered);
    host.dataset.zoom = camera.zoom.toFixed(3);
    host.dataset.azimuth = controls.getAzimuthalAngle().toFixed(3);
    host.dataset.polar = controls.getPolarAngle().toFixed(3);
    host.dataset.drawCalls = String(renderer.info.render.calls);
    host.dataset.triangles = String(renderer.info.render.triangles);
    host.dataset.markerCount = String(markers.length);
    host.dataset.visibleMarkers = String(visibleMarkers);
    host.dataset.targetX = controls.target.x.toFixed(3);
    host.dataset.targetZ = controls.target.z.toFixed(3);
    if (moved && controls.enableDamping) requestRender();
  }
  function requestRender() {
    if (!frame && !disposed && visible && !document.hidden && !rendering) frame = requestAnimationFrame(render);
  }
  function changed() {
    layoutReady = false;
    window.clearTimeout(settleTimer);
    settleTimer=window.setTimeout(()=>{layoutReady=true;requestRender();},140);
    requestRender();
  }
  function startInteraction() {interacting=true;layoutReady=false;requestRender();}
  function endInteraction() {interacting=false;changed();}
  function resize() {
    width = host.clientWidth;
    height = host.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    const viewWidth = Math.max(9.8, 8.5 * aspect);
    camera.left = -viewWidth / 2;
    camera.right = viewWidth / 2;
    camera.top = viewWidth / aspect / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    leaders.setAttribute('viewBox',`0 0 ${width} ${height}`);
    requestRender();
  }
  function visibility() {
    if (document.hidden && frame) { cancelAnimationFrame(frame); frame = 0; }
    else requestRender();
  }
  function lost(event: Event) { event.preventDefault(); onLost(); }
  function keyboard(event: KeyboardEvent) {
    // Leave focused landmark buttons and form fields to their native keyboard behavior.
    if (event.target !== host) return;
    if (event.key === '+' || event.key === '=') { event.preventDefault(); zoom(1); }
    if (event.key === '-') { event.preventDefault(); zoom(-1); }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); controls.rotateLeft(event.key === 'ArrowLeft' ? .15 : -.15); requestRender();
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); controls.rotateUp(event.key === 'ArrowUp' ? .1 : -.1); requestRender();
    }
    if (event.key === 'Home') { event.preventDefault(); reset(); }
  }
  function zoom(direction: 1 | -1) {
    const factor = 1.22;
    camera.zoom = THREE.MathUtils.clamp(camera.zoom * (direction === 1 ? factor : 1 / factor), controls.minZoom, controls.maxZoom);
    camera.updateProjectionMatrix();
    controls.update(); requestRender();
  }
  function reset() {
    // Flush damping so an in-flight gesture cannot pull the reset camera away again.
    const damping = controls.enableDamping;
    controls.enableDamping = false;
    controls.update(); controls.reset();
    controls.enableDamping = damping;
    requestRender();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) requestRender(); else if (frame) {cancelAnimationFrame(frame); frame = 0;} });
  intersection.observe(host);
  controls.addEventListener('change', changed);
  controls.addEventListener('start', startInteraction);
  controls.addEventListener('end', endInteraction);
  host.addEventListener('keydown', keyboard);
  renderer.domElement.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', visibility);
  resize();
  return {
    setMarkers(next) {
      leaders.replaceChildren();
      markers = next.map(marker => {
        const line = document.createElementNS('http://www.w3.org/2000/svg','line');
        leaders.appendChild(line);
        return {...marker,line,featured:isFeaturedMapPlace(marker.place),position:mapPosition(marker.place.x, marker.place.y).add(new THREE.Vector3(0, .12, 0))};
      });
      layoutReady = true;
      requestRender();
    },
    zoom,
    rotate(direction) { controls.rotateLeft(direction * .25); requestRender(); },
    reset,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
      observer.disconnect(); intersection.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      host.removeEventListener('keydown', keyboard);
      renderer.domElement.removeEventListener('webglcontextlost', lost);
      controls.removeEventListener('change', changed);
      controls.removeEventListener('start', startInteraction);
      controls.removeEventListener('end', endInteraction);
      controls.dispose();
      terrain.traverse(object => {
        if ('geometry' in object) (object.geometry as THREE.BufferGeometry).dispose();
        if ('material' in object) {
          const material = object.material as THREE.Material | THREE.Material[];
          (Array.isArray(material) ? material : [material]).forEach(item => item.dispose());
        }
      });
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
      leaders.remove();
      markers = [];
    },
  };
}
