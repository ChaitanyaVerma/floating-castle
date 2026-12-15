// Small shared helpers: seeded random numbers, easing, and an instanced "block" builder.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Seeded PRNG so the scene layout is identical on every load (good for video takes).
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rand = mulberry32(20241);
export const range = (a, b) => a + (b - a) * rand();
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const easeInOut = (t) => t * t * (3 - 2 * t);
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

// Collects many boxes (bricks, slabs, merlons) and turns them into ONE InstancedMesh.
// One draw call for the whole castle keeps the frame rate high.
export class BlockBuilder {
  constructor() { this.items = []; }
  add(x, y, z, sx, sy, sz, color, ry = 0) { this.items.push({ x, y, z, sx, sy, sz, color, ry }); }
  build(material, geometry = new RoundedBoxGeometry(1, 1, 1, 2, 0.07)) {
    const mesh = new THREE.InstancedMesh(geometry, material, this.items.length);
    const d = new THREE.Object3D();
    this.items.forEach((b, i) => {
      d.position.set(b.x, b.y, b.z);
      d.rotation.set(0, b.ry, 0);
      d.scale.set(b.sx, b.sy, b.sz);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      mesh.setColorAt(i, b.color);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

// Picks a colour between colour stops keyed by a number (used by the day-night cycle).
export function sampleStops(stops, v, out = new THREE.Color()) {
  if (v <= stops[0][0]) return out.copy(stops[0][1]);
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0]) {
      const t = (v - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
      return out.copy(stops[i - 1][1]).lerp(stops[i][1], t);
    }
  }
  return out.copy(stops[stops.length - 1][1]);
}
export const stops = (arr) => arr.map(([k, hex]) => [k, new THREE.Color(hex)]);

// GLSL value noise shared by several shaders.
export const GLSL_NOISE = /* glsl */`
  float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
    return mix(mix(hash12(i), hash12(i+vec2(1,0)), u.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), u.x), u.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for(int i=0;i<4;i++){ s += a*vnoise(p); p *= 2.03; a *= .5; } return s; }
`;
