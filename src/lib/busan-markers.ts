import * as THREE from 'three';
import type { Place } from './types';
import { getClusterNation, getMapNation, type MapNation } from './map-nations';

export type MapSprite = {
  id: string;
  place?: Place;
  members: Place[];
  position: THREE.Vector3;
  width: number;
  height: number;
  kind: 'landmark' | 'pin' | 'cluster';
};

const TILE = 128;
const COLUMNS = 16;
const ATLAS_SIZE = TILE * COLUMNS;
const CAPACITY = 1024;

/** One billboard batch, shared geometry and atlas; no per-landmark draw calls. */
export function createMarkerLayer(invalidate: (relayout?: boolean) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = ATLAS_SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Marker atlas is unavailable');
  const ctx = context;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  const entries = new Map<string, number>();
  const pending = new Set<HTMLImageElement>();
  const loaded = new Set<string>();
  /** Art height above the anchor, as a share of the tile, by image URL. */
  const artHeights = new Map<string, number>();
  /** Gap under the visible art, above the anchor, as a share of the tile. */
  const artBottoms = new Map<string, number>();
  let disposed = false;

  function circle(x: number, y: number, radius: number, fill: string, stroke = '#ffffff') {
    ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
    ctx.lineWidth=5;ctx.strokeStyle=stroke;ctx.stroke();
  }
  function flagBadge(nation: MapNation, x: number, y: number, width: number, height: number, fontSize: number) {
    ctx.beginPath();ctx.roundRect(x,y,width,height,Math.min(12,height/3));
    ctx.fillStyle='#fffcff';ctx.fill();ctx.strokeStyle='#dbc3e7';ctx.lineWidth=3;ctx.stroke();
    ctx.font=`${fontSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(nation.flag,x+width/2,y+height/2+1);
  }
  function flagPin(nation: MapNation) {
    ctx.beginPath();ctx.moveTo(64,84);ctx.lineTo(64,116);ctx.strokeStyle='#fff';ctx.lineWidth=9;ctx.stroke();
    ctx.strokeStyle='#bb7ac2';ctx.lineWidth=4;ctx.stroke();circle(64,119,6,'#ba73c3');
    flagBadge(nation,9,10,110,83,76);
  }
  function spriteNation(sprite: MapSprite) {
    return sprite.kind==='cluster' ? getClusterNation(sprite.members) : getMapNation(sprite.place!);
  }
  function plainPin() {
    ctx.beginPath();ctx.moveTo(64,70);ctx.lineTo(64,114);ctx.strokeStyle='#fff';ctx.lineWidth=9;ctx.stroke();
    ctx.strokeStyle='#bb7ac2';ctx.lineWidth=4;ctx.stroke();circle(64,119,6,'#ba73c3');circle(64,58,20,'#f3e8fa','#c98fd0');
  }
  function spriteKey(sprite: MapSprite) {
    // Landmark art carries no flag: the label above it shows the occupier once.
    if (sprite.kind==='landmark') return `image:${sprite.place!.image}`;
    const nation=spriteNation(sprite);
    return sprite.kind==='cluster' ? `cluster:${sprite.members.length}:${nation.flag}` : `pin:${nation.flag}`;
  }
  function entry(sprite: MapSprite) {
    const nation=spriteNation(sprite);
    const key=spriteKey(sprite);
    const existing = entries.get(key);
    if (existing !== undefined) return existing;
    // Every batch reserves its nation's flag tiles first. A full atlas may omit
    // an illustration, but must never show another country's cached tile.
    if (entries.size >= COLUMNS * COLUMNS) return entries.get(`pin:${nation.flag}`)!;
    const index = entries.size;
    entries.set(key,index);
    const x = index % COLUMNS * TILE, y = Math.floor(index / COLUMNS) * TILE;
    ctx.save();ctx.translate(x,y);
    if (sprite.kind === 'cluster') {
      circle(64,52,47,'#f7f2fc','#cfa4df');
      ctx.fillStyle='#7a438e';ctx.font='700 42px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(sprite.members.length),64,49);
      flagBadge(nation,31,82,66,41,39);
    } else if (sprite.kind === 'pin') {
      flagPin(nation);
    } else {
      // A small dot marks the spot until the art loads; failure falls back to a pin.
      circle(64,118,6,'#c58ccc');
      const image = new Image();
      pending.add(image);image.decoding='async';
      image.onload=()=>{
        pending.delete(image);
        image.onload=null;image.onerror=null;
        if (disposed) return;
        ctx.save();ctx.translate(x,y);ctx.clearRect(0,0,TILE,TILE);
        const scale = Math.min(120/image.naturalWidth,112/image.naturalHeight);
        const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
        ctx.drawImage(image,(128-w)/2,124-h,w,h);
        ctx.restore();texture.needsUpdate=true;loaded.add(key);
        // Measure the visible picture (not the image's transparent padding), so
        // name tags land on the same part of every artwork.
        let top=124-h,bottom=124;
        try {
          const alpha=ctx.getImageData(x,y,TILE,TILE).data;
          const rows:number[]=[];
          for(let row=0;row<TILE;row++){for(let col=0;col<TILE;col+=2){if(alpha[(row*TILE+col)*4+3]>40){rows.push(row);break;}}}
          if(rows.length){top=rows[0];bottom=rows[rows.length-1]+1;}
        } catch { /* keep the image box */ }
        artHeights.set(image.src,(TILE-top)/TILE);
        artBottoms.set(image.src,(TILE-bottom)/TILE);
        // Name tags sit on the art itself: place them again for the measured shape.
        invalidate(true);
      };
      image.onerror=()=>{
        pending.delete(image);
        image.onload=null;image.onerror=null;
        if(disposed)return;
        ctx.save();ctx.translate(x,y);ctx.clearRect(0,0,TILE,TILE);plainPin();ctx.restore();
        texture.needsUpdate=true;invalidate();
      };
      image.src=sprite.place!.image;
    }
    ctx.restore();texture.needsUpdate=true;
    return index;
  }

  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
  geometry.setIndex([0,1,2,0,2,3]);
  const anchors = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY*3),3).setUsage(THREE.DynamicDrawUsage);
  const sizes = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY*2),2).setUsage(THREE.DynamicDrawUsage);
  const atlasRects = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY*4),4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('markerAnchor',anchors);
  geometry.setAttribute('markerSize',sizes);
  geometry.setAttribute('atlasRect',atlasRects);
  geometry.instanceCount=0;
  const material = new THREE.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
    uniforms:{atlas:{value:texture},viewport:{value:new THREE.Vector2(1,1)}},
    vertexShader:`
      attribute vec3 markerAnchor;
      attribute vec2 markerSize;
      attribute vec4 atlasRect;
      uniform vec2 viewport;
      varying vec2 vAtlasUv;
      void main() {
        vec4 anchor = projectionMatrix * modelViewMatrix * vec4(markerAnchor, 1.0);
        anchor.xy += position.xy * markerSize / viewport * 2.0 * anchor.w;
        gl_Position = anchor;
        vAtlasUv = atlasRect.xy + uv * atlasRect.zw;
      }
    `,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec2 vAtlasUv;
      void main() {
        gl_FragColor = texture2D(atlas, vAtlasUv);
        if (gl_FragColor.a < 0.02) discard;
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry,material);
  mesh.frustumCulled=false;mesh.renderOrder=20;

  return {
    mesh,
    setViewport(width:number,height:number) { material.uniforms.viewport.value.set(width,height); },
    setMarkers(sprites:MapSprite[]) {
      geometry.instanceCount=Math.min(CAPACITY,sprites.length);
      const shown=sprites.slice(0,CAPACITY);
      const nations=new Map(shown.map(sprite=>{const nation=spriteNation(sprite);return [nation.flag,nation] as const;}));
      const required=new Set([...shown.map(spriteKey),...[...nations.keys()].map(flag=>`pin:${flag}`)]);
      const missing=[...required].filter(key=>!entries.has(key)).length;
      // Reclaim old zoom/search combinations as a batch. No stale async image
      // callback can paint over the newly assigned atlas tiles.
      if(entries.size+missing>COLUMNS*COLUMNS) {
        pending.forEach(image=>{image.onload=null;image.onerror=null;});pending.clear();entries.clear();loaded.clear();
        ctx.clearRect(0,0,ATLAS_SIZE,ATLAS_SIZE);texture.needsUpdate=true;
      }
      for(const nation of nations.values()) {
        const place={id:`flag-${nation.code}`,nation:nation.flag} as Place;
        entry({id:place.id,place,members:[place],position:new THREE.Vector3(),width:32,height:32,kind:'pin'});
      }
      shown.forEach((sprite,i)=>{
        const index=entry(sprite);
        anchors.setXYZ(i,sprite.position.x,sprite.position.y,sprite.position.z);
        sizes.setXY(i,sprite.width,sprite.height);
        atlasRects.setXYZW(i,index%COLUMNS/COLUMNS,1-(Math.floor(index/COLUMNS)+1)/COLUMNS,1/COLUMNS,1/COLUMNS);
      });
      anchors.needsUpdate=sizes.needsUpdate=atlasRects.needsUpdate=true;
    },
    get loadedImages() { return loaded.size; },
    /** Share of a landmark tile covered by its art, measured from the anchor. */
    artHeight(sprite:MapSprite) {
      if (sprite.kind!=='landmark') return 1;
      const image=sprite.place!.image;
      const absolute=typeof window==='undefined' ? image : new URL(image,window.location.href).href;
      return artHeights.get(absolute) ?? 116/TILE;
    },
    /** Share of the tile between the anchor and the bottom of the visible art. */
    artBottom(sprite:MapSprite) {
      if (sprite.kind!=='landmark') return 0;
      const image=sprite.place!.image;
      const absolute=typeof window==='undefined' ? image : new URL(image,window.location.href).href;
      return artBottoms.get(absolute) ?? 4/TILE;
    },
    dispose() {
      disposed=true;
      pending.forEach(image=>{image.onload=null;image.onerror=null;});pending.clear();
      entries.clear();loaded.clear();
      geometry.dispose();material.dispose();texture.dispose();
    },
  };
}
