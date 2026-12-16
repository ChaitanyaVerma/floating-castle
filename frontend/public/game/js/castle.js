// castle.js: the floating castle board. Five stone platforms at different heights
// (courtyard in the middle, four wings around it) joined by stairs and bridges, each
// resting on a floating rock island. Nearly every block goes into ONE InstancedMesh.
import * as THREE from 'three';
import { rand, range, BlockBuilder } from './util.js';
import { createPeg } from './peg.js';

const SAND = [0xdcbc8e, 0xe6cda2, 0xcfae7f, 0xd8b98a, 0xe2c497];
const CREAM = [0xf1e2c2, 0xeadab6, 0xf5e8cc];
const ROCK = [0xa07552, 0xb3865f, 0x8e6646, 0xc0946a, 0x9a6e4c];
const WOOD = [0x8a5a34, 0x7a4e2c, 0x936238];
function tint(hex, v = 0.07) {
  const c = new THREE.Color(hex);
  c.offsetHSL((rand() - 0.5) * 0.012, (rand() - 0.5) * 0.06, (rand() - 0.5) * v);
  return c;
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const sand = () => tint(pick(SAND));

// The courtyard: 7x7 squares of 1.2, top at y = 0.
const CELL = 1.2, CH = 4.2;
const W = {
  C: { x0: -CH, x1: CH, z0: -CH, z1: CH, top: 0, thick: 1.4 },
  // Compact, stacked layout like the reference: every wing touches the courtyard.
  UL: { x0: -8.4, x1: -CH, z0: -CH, z1: 1.2, top: 3.0, thick: 5.8 },     // high terrace with the domed tower
  LEDGE: { x0: -8.4, x1: -CH, z0: 1.2, z1: 6.6, top: -1.6, thick: 1.2 }, // mid ledge under the big stair
  UR: { x0: -1.2, x1: CH, z0: -8.4, z1: -CH, top: 0, thick: 1.4 },       // three-storey hall
  LL: { x0: -8.4, x1: -2.4, z0: 6.6, z1: 10.2, top: -4.6, thick: 1.2 },  // lower-left island with the pond
  LR: { x0: CH, x1: 9.0, z0: -1.8, z1: CH, top: -4.0, thick: 1.2 },      // lower-right island, route start
};

// Staggered bricks along X or Z.
function brickRun(B, axis, a0, a1, c, y0, y1, thick, palette = SAND) {
  const L = 0.6, rows = Math.max(1, Math.round((y1 - y0) / 0.3)), h = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) {
    for (let s = a0 - (r % 2 ? L / 2 : 0); s < a1 - 0.01; s += L) {
      const ss = Math.max(s, a0), e = Math.min(s + L, a1), len = e - ss;
      if (len < 0.08) continue;
      const mid = (ss + e) / 2, y = y0 + h * (r + 0.5), col = tint(pick(palette));
      if (axis === 'x') B.add(mid, y, c, len - 0.035, h - 0.035, thick, col);
      else B.add(c, y, mid, thick, h - 0.035, len - 0.035, col);
    }
  }
}
// Solid box with bricks on all four sides.
function brickBox(B, cx, cz, w, d, y0, y1, palette = SAND) {
  const t = 0.14;
  B.add(cx, (y0 + y1) / 2, cz, w - 0.12, y1 - y0, d - 0.12, tint(0xb89a70));
  brickRun(B, 'x', cx - w / 2, cx + w / 2, cz + d / 2 - t / 2, y0, y1, t, palette);
  brickRun(B, 'x', cx - w / 2, cx + w / 2, cz - d / 2 + t / 2, y0, y1, t, palette);
  brickRun(B, 'z', cz - d / 2 + t, cz + d / 2 - t, cx + w / 2 - t / 2, y0, y1, t, palette);
  brickRun(B, 'z', cz - d / 2 + t, cz + d / 2 - t, cx - w / 2 + t / 2, y0, y1, t, palette);
}
function merlonRing(B, cx, cz, w, y) {
  const h = w / 2 - 0.1, step = 0.32;
  for (let s = -w / 2 + step / 2; s < w / 2; s += step * 2) {
    B.add(cx + s, y + 0.15, cz + h, step * 0.9, 0.3, 0.2, sand());
    B.add(cx + s, y + 0.15, cz - h, step * 0.9, 0.3, 0.2, sand());
    if (Math.abs(s) < h - 0.15) {
      B.add(cx + h, y + 0.15, cz + s, 0.2, 0.3, step * 0.9, sand());
      B.add(cx - h, y + 0.15, cz + s, 0.2, 0.3, step * 0.9, sand());
    }
  }
}

export function createCastle() {
  const group = new THREE.Group();
  const B = new BlockBuilder();
  const mats = {
    stone: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
    plain: new THREE.MeshStandardMaterial({ color: 0xe2c9a0, roughness: 0.85 }),
    roof: new THREE.MeshStandardMaterial({ color: 0xc4552e, roughness: 0.6 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xe2ad48, metalness: 0.7, roughness: 0.3 }),
    teal: new THREE.MeshStandardMaterial({ color: 0x3ab0a8, metalness: 0.35, roughness: 0.35 }),
    glow: new THREE.MeshStandardMaterial({ color: 0xffd38a, emissive: 0xffa53c, emissiveIntensity: 2 }),
    banner: new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.8, side: THREE.DoubleSide }),
    leaf: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true }),
    bark: new THREE.MeshStandardMaterial({ color: 0x8a5d36, roughness: 0.9 }),
    channel: new THREE.MeshStandardMaterial({ color: 0x5cc0dc, emissive: 0x1a6a88, emissiveIntensity: 0.5, roughness: 0.1 }),
  };
  const dark = () => tint(0x2a2018, 0.02);
  const leaves = [], lanternSpots = [], banners = [], waterfalls = [], fragments = [];

  // ---------- helpers ----------
  function strand(x, y, z, nx, nz, len) { // ivy hanging down a face with normal (nx, nz)
    const n = Math.floor(len * 16);
    let wob = 0;
    for (let i = 0; i < n; i++) {
      wob += (rand() - 0.5) * 0.06;
      const side = (rand() - 0.5) * 2 * (0.1 * (1 - i / n) + 0.04) + wob, off = 0.05 + rand() * 0.06;
      leaves.push({ x: x - nz * side + nx * off, y: y - (i / n) * len, z: z + nx * side + nz * off,
        s: range(0.06, 0.12) * (1 - 0.4 * i / n), c: tint(pick([0x5e9a34, 0x76b042, 0x4c8a2c, 0x8cc04e]), 0.08) });
    }
  }
  function bush(x, y, z, r = 0.2, n = 6) {
    for (let k = 0; k < n; k++) leaves.push({ x: x + range(-r, r), y: y + range(0.04, r), z: z + range(-r, r), s: range(0.08, 0.15) * (r / 0.2), c: tint(0x5f9a35, 0.08) });
  }
  const addLantern = (x, y, z) => lanternSpots.push(new THREE.Vector3(x, y, z));

  // Floating rock island under a platform: layers of rough blocks that taper downward.
  function rockIsland(p, layers) {
    const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, w = p.x1 - p.x0, d = p.z1 - p.z0;
    let y = p.top - p.thick, dx = 0, dz = 0;
    for (let k = 0; k < layers; k++) {
      const f = k / layers, sw = w * (1 - f * 0.82) * range(0.9, 1.02), sd = d * (1 - f * 0.82) * range(0.9, 1.02);
      dx += range(-0.25, 0.25); dz += range(-0.25, 0.25);
      const nx = Math.max(1, Math.round(sw / 1.1)), nz = Math.max(1, Math.round(sd / 1.1));
      const h = range(0.6, 0.9);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const edge = i === 0 || j === 0 || i === nx - 1 || j === nz - 1;
        if (edge && k > 0 && rand() < 0.25) continue;
        const bx = cx + dx + (i + 0.5 - nx / 2) * (sw / nx), bz = cz + dz + (j + 0.5 - nz / 2) * (sd / nz);
        const hh = h * range(0.8, 1.5);
        B.add(bx + range(-0.1, 0.1), y - hh / 2 + range(0, 0.2), bz + range(-0.1, 0.1), (sw / nx) * range(0.85, 1.1), hh, (sd / nz) * range(0.85, 1.1), tint(pick(ROCK), 0.1));
      }
      y -= h * 0.9;
    }
    B.add(cx + dx, y - 0.4, cz + dz, 0.6, 0.9, 0.6, tint(pick(ROCK)));
    // a few loose stones floating below and beside the island
    for (let k = 0; k < 4; k++) {
      fragments.push({ x: cx + range(-w * 0.6, w * 0.6), y: y - range(0.5, 2.5), z: cz + range(-d * 0.6, d * 0.6), s: range(0.25, 0.5), phase: rand() * 6 });
    }
  }

  // A stone platform: brick body, tiled top, cornice, rock island underneath, ivy on the edges.
  function platform(p, { tile, layers = 6, ivy = 8 } = {}) {
    const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, w = p.x1 - p.x0, d = p.z1 - p.z0;
    brickBox(B, cx, cz, w, d, p.top - p.thick, p.top - 0.2);
    brickRun(B, 'x', p.x0 - 0.06, p.x1 + 0.06, p.z1 + 0.03, p.top - 0.34, p.top - 0.14, 0.2, CREAM);
    brickRun(B, 'x', p.x0 - 0.06, p.x1 + 0.06, p.z0 - 0.03, p.top - 0.34, p.top - 0.14, 0.2, CREAM);
    brickRun(B, 'z', p.z0 + 0.07, p.z1 - 0.07, p.x1 + 0.03, p.top - 0.34, p.top - 0.14, 0.2, CREAM);
    brickRun(B, 'z', p.z0 + 0.07, p.z1 - 0.07, p.x0 - 0.03, p.top - 0.34, p.top - 0.14, 0.2, CREAM);
    const nx = Math.round(w / CELL), nz = Math.round(d / CELL), cw = w / nx, cd = d / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = p.x0 + (i + 0.5) * cw, z = p.z0 + (j + 0.5) * cd;
      const col = tile ? tile(x, z) : undefined;
      if (col === null) continue;
      B.add(x, p.top - 0.1, z, cw - 0.05, 0.2, cd - 0.05, col || tint(pick(SAND)));
      if (rand() < 0.07) bush(x + cw / 2, p.top - 0.02, z + cd / 2, 0.08, 3); // weeds between tiles
    }
    if (layers) rockIsland(p, layers);
    for (let k = 0; k < ivy; k++) {
      const side = Math.floor(rand() * 4);
      const [nx2, nz2] = [[1, 0], [-1, 0], [0, 1], [0, -1]][side];
      const x = nx2 ? (nx2 > 0 ? p.x1 : p.x0) + nx2 * 0.05 : range(p.x0 + 0.3, p.x1 - 0.3);
      const z = nz2 ? (nz2 > 0 ? p.z1 : p.z0) + nz2 * 0.05 : range(p.z0 + 0.3, p.z1 - 0.3);
      strand(x, p.top - 0.05, z, nx2, nz2, range(0.6, p.thick + 1.2));
    }
  }

  // Low stone railing (posts + top rail) along a line, skipping gaps [a0, a1].
  function railing(axis, a0, a1, c, y, gaps = [], lanternEnds = true) {
    const segs = [];
    let s = a0;
    for (const [g0, g1] of gaps) { segs.push([s, g0]); s = g1; }
    segs.push([s, a1]);
    for (const [s0, s1] of segs) {
      if (s1 - s0 < 0.2) continue;
      const n = Math.max(1, Math.round((s1 - s0) / 0.8));
      for (let k = 0; k <= n; k++) {
        const a = s0 + (k / n) * (s1 - s0);
        const end = k === 0 || k === n;
        const h = end ? 0.6 : 0.45;
        if (axis === 'x') B.add(a, y + h / 2, c, 0.2, h, 0.2, tint(pick(CREAM)));
        else B.add(c, y + h / 2, a, 0.2, h, 0.2, tint(pick(CREAM)));
        if (end && lanternEnds && gaps.length) addLantern(axis === 'x' ? a : c, y + h, axis === 'x' ? c : a);
      }
      const mid = (s0 + s1) / 2, len = s1 - s0;
      if (axis === 'x') B.add(mid, y + 0.42, c, len, 0.1, 0.14, tint(0xead7b0));
      else B.add(c, y + 0.42, mid, 0.14, 0.1, len, tint(0xead7b0));
    }
  }
  function railRect(p, gaps) { // gaps: {n,s,e,w}: arrays of [a0,a1]
    const i = 0.1;
    railing('x', p.x0, p.x1, p.z0 + i, p.top, gaps.n || []);
    railing('x', p.x0, p.x1, p.z1 - i, p.top, gaps.s || []);
    railing('z', p.z0 + 0.2, p.z1 - 0.2, p.x1 - i, p.top, gaps.e || []);
    railing('z', p.z0 + 0.2, p.z1 - 0.2, p.x0 + i, p.top, gaps.w || []);
  }

  // Stairs (or a flat walkway when y0 == y1) along an axis, with side walls and support pillars.
  function stairs(axis, a0, a1, c, y0, y1, width, { wood = false, supports = 1, drop = 2.5, floor } = {}) {
    const dy = y1 - y0, n = Math.abs(dy) < 0.01 ? Math.max(1, Math.round(Math.abs(a1 - a0) / 0.6)) : Math.max(1, Math.round(Math.abs(dy) / 0.27));
    const run = (a1 - a0) / n, tops = [];
    const pal = wood ? WOOD : CREAM;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + 0.5) * run, top = y0 + (i + 1) * dy / n;
      tops.push([a, top]);
      const L = Math.abs(run) + 0.02;
      if (axis === 'x') B.add(a, top - 0.25, c, L, 0.5, width, tint(pick(pal)));
      else B.add(c, top - 0.25, a, width, 0.5, L, tint(pick(pal)));
      for (const sgn of [-1, 1]) {
        const sc = c + sgn * (width / 2 + 0.08);
        if (axis === 'x') B.add(a, top - 0.1, sc, L, 0.8, 0.16, tint(pick(wood ? WOOD : SAND)));
        else B.add(sc, top - 0.1, a, 0.16, 0.8, L, tint(pick(wood ? WOOD : SAND)));
      }
    }
    for (let k = 1; k <= supports; k++) {
      const [a, top] = tops[Math.floor((k / (supports + 1)) * n)];
      const yb = top - 0.5, h = floor !== undefined ? yb - floor : drop;
      if (h < 0.3) continue;
      if (axis === 'x') B.add(a, yb - h / 2, c, 0.42, h, 0.42, tint(pick(SAND)));
      else B.add(c, yb - h / 2, a, 0.42, h, 0.42, tint(pick(SAND)));
      const px = axis === 'x' ? a : c, pz = axis === 'x' ? c : a;
      if (floor === undefined) B.add(px, yb - h - 0.25, pz, 0.6, 0.5, 0.6, tint(pick(ROCK)));
      strand(px + 0.22, yb, pz, 1, 0, range(0.6, 1.4));
    }
    return tops;
  }

  // Red banner with a gold fleur-de-lis that waves in the breeze.
  const fleurGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.12); s.quadraticCurveTo(0.05, 0.05, 0.02, -0.02); s.lineTo(0.07, -0.02);
    s.quadraticCurveTo(0.12, 0.08, 0.09, 0.03); s.quadraticCurveTo(0.14, -0.01, 0.06, -0.05);
    s.lineTo(0.03, -0.05); s.lineTo(0.04, -0.11); s.lineTo(-0.04, -0.11); s.lineTo(-0.03, -0.05);
    s.lineTo(-0.06, -0.05); s.quadraticCurveTo(-0.14, -0.01, -0.09, 0.03); s.quadraticCurveTo(-0.12, 0.08, -0.07, -0.02);
    s.lineTo(-0.02, -0.02); s.quadraticCurveTo(-0.05, 0.05, 0, 0.12);
    return new THREE.ShapeGeometry(s, 6);
  })();
  function addBanner(x, y, z, nx, nz, w = 0.5, h = 0.9) {
    const g = new THREE.Group();
    const geo = new THREE.PlaneGeometry(w, h, 4, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i);
      if (vy < -h / 2 + 0.01) pos.setY(i, vy - 0.16 * (1 - Math.abs(vx) / (w / 2)));
    }
    geo.translate(0, -h / 2, 0);
    const base = Float32Array.from(pos.array);
    const cloth = new THREE.Mesh(geo, mats.banner);
    const em = new THREE.Mesh(fleurGeo, mats.gold);
    em.scale.setScalar(w * 2.2);
    em.position.set(0, -h * 0.48, 0.04);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, w + 0.14, 8), mats.gold);
    rod.rotation.z = Math.PI / 2;
    g.add(cloth, em, rod);
    g.position.set(x + nx * 0.06, y, z + nz * 0.06);
    g.rotation.y = Math.atan2(nx, nz);
    group.add(g);
    banners.push({ geo, base, phase: rand() * 6, h, em });
  }

  const roofGeo = new THREE.ConeGeometry(1, 1, 4, 1);
  roofGeo.rotateY(Math.PI / 4);
  const finialGeo = new THREE.SphereGeometry(0.1, 12, 8);
  function tower(cx, cz, size, y0, y1, roof = 'cone') {
    brickBox(B, cx, cz, size, size, y0, y1);
    merlonRing(B, cx, cz, size, y1);
    if (roof === 'cone') {
      const r = new THREE.Mesh(roofGeo, mats.roof);
      r.scale.set(size * 0.62, size * 0.85, size * 0.62);
      r.position.set(cx, y1 + size * 0.42, cz);
      const f = new THREE.Mesh(finialGeo, mats.gold);
      f.position.set(cx, y1 + size * 0.88, cz);
      group.add(r, f);
    }
  }
  function pegAt(x, y, z, hex, ry = 0) { // decorative knight on a round stone base
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.1, 24), mats.plain);
    base.position.set(x, y + 0.05, z);
    const k = createPeg(hex);
    k.position.set(x, y + 0.1, z);
    k.rotation.y = ry;
    group.add(base, k);
  }

  // =================== COURTYARD (centre, y = 0) ===================
  const path = []; // ordered peg path
  const C = W.C;
  const pathKeys = new Set();
  const courtPath = [[3.6, 3.6], [2.4, 3.6], [1.2, 3.6], [0, 3.6], [-1.2, 3.6], [-2.4, 3.6], [-2.4, 2.4], [-1.2, 2.4], [0, 2.4]];
  courtPath.forEach(([x, z]) => pathKeys.add(`${x.toFixed(1)},${z.toFixed(1)}`));
  let pathIndex = 0;
  const pathColor = () => { const k = pathIndex++; return k % 5 === 4 ? tint(0xe6b552, 0.03) : tint(pick(CREAM), 0.03); };
  platform(C, {
    layers: 8, ivy: 14,
    tile: (x, z) => {
      const key = `${x.toFixed(1)},${z.toFixed(1)}`;
      if (pathKeys.has(key)) return tint(0xf6ead0, 0.03);
      if (Math.abs(x) < 1.3 && Math.abs(z) < 1.3) return tint(0x8a9fa3, 0.04); // slate square under the dice
      return Math.abs(x) < 2 && Math.abs(z) < 2 ? tint(0x9fb0b0, 0.04) : tint(pick(SAND));
    },
  });
  // raised path squares (slightly lighter and taller so the route reads clearly)
  courtPath.forEach(([x, z], k) => {
    B.add(x, 0.02, z, CELL - 0.14, 0.08, CELL - 0.14, k === courtPath.length - 1 ? tint(0xe6b552, 0.02) : pathColor());
  });
  // gold frame on the floor around the pedestal
  for (const s of [-1, 1]) {
    B.add(0, 0.01, s * 1.95, 4.0, 0.04, 0.12, tint(0xe2ad48, 0.02));
    B.add(s * 1.95, 0.01, 0, 0.12, 0.04, 4.0, tint(0xe2ad48, 0.02));
  }
  // Dice pedestal: three concentric steps with gold trim and corner pillars with lanterns.
  const tiers = [[3.0, 0.3, 0xd9a24e], [2.4, 0.3, 0xeadab6], [1.85, 0.28, 0xe8c27a]];
  let ty = 0;
  for (const [w, h, hex] of tiers) {
    B.add(0, ty + h / 2, 0, w, h, w, tint(hex, 0.02));
    B.add(0, ty + h - 0.02, 0, w + 0.06, 0.05, w + 0.06, tint(0xe2ad48, 0.02));
    ty += h;
  }
  const pedestalTop = ty + 0.03;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    B.add(sx * 1.65, 0.4, sz * 1.65, 0.28, 0.8, 0.28, tint(pick(CREAM)));
    B.add(sx * 1.65, 0.82, sz * 1.65, 0.36, 0.06, 0.36, tint(0xe2ad48, 0.02));
    addLantern(sx * 1.65, 0.85, sz * 1.65);
  }
  railRect({ x0: C.x0, x1: C.x1, z0: C.z0, z1: C.z1, top: 0 }, {
    e: [[3.0, 4.2]], w: [[1.3, 2.5], [2.9, 3.9]], n: [[-1.0, 3.0]],
  });
  bush(-3.6, 0, -3.6, 0.35, 12);
  bush(-3.6, 0, 0.4, 0.3, 8);
  // banners hanging on the courtyard's outer walls
  addBanner(CH + 0.02, -0.2, 0.6, 1, 0); addBanner(CH + 0.02, -0.2, -2.6, 1, 0);
  addBanner(1.2, -0.2, CH + 0.02, 0, 1); addBanner(3.0, -0.2, CH + 0.02, 0, 1);
  addBanner(-1.8, -0.2, CH + 0.02, 0, 1);
  pegAt(-3.6, 0, -2.4, 0x2456c4, Math.PI / 2);
  pegAt(-2.4, 0, -3.6, 0xd42a2a, Math.PI * 0.25);
  pegAt(-2.4, 0, 0, 0x2456c4, Math.PI / 2);

  // =================== LOWER RIGHT island (start of the route) ===================
  const LR = W.LR;
  const lrPath = [[6.0, -1.2], [7.2, -1.2], [8.4, -1.2], [8.4, 0], [8.4, 1.2], [8.4, 2.4], [8.4, 3.6]];
  const onLr = (x, z) => lrPath.findIndex(([px, pz]) => Math.abs(px - x) < 0.1 && Math.abs(pz - z) < 0.1);
  platform(LR, { layers: 7, ivy: 12, tile: (x, z) => { const k = onLr(x, z); return k === 0 ? tint(0xc8433a, 0.03) : k > 0 ? tint(0xf6ead0, 0.03) : undefined; } });
  lrPath.forEach(([x, z]) => path.push(new THREE.Vector3(x, LR.top, z)));
  railRect(LR, { w: [[LR.z0, LR.z1]] });
  tower(5.2, 0.6, 1.0, LR.top - 0.2, LR.top + 2.0);
  tower(6.6, 2.0, 1.0, LR.top - 0.2, LR.top + 1.4);
  addBanner(5.72, LR.top + 1.8, 0.6, 1, 0, 0.38, 0.65);
  addBanner(6.6, LR.top + 1.2, 2.52, 0, 1, 0.38, 0.65);
  pegAt(7.2, LR.top, 1.2, 0x2456c4, Math.PI);
  // stairs LR -> courtyard (part of the route)
  const lrStairs = stairs('x', CH, 7.6, 3.6, 0, LR.top, 1.1, { supports: 2, floor: LR.top });
  for (const i of [13, 10, 7, 4, 1]) path.push(new THREE.Vector3(lrStairs[i][0], lrStairs[i][1], 3.6));
  courtPath.forEach(([x, z]) => path.push(new THREE.Vector3(x, 0.06, z)));

  // =================== MID LEDGE (left, below the big stair) ===================
  const LEDGE = W.LEDGE;
  platform(LEDGE, { layers: 6, ivy: 10 });
  railRect(LEDGE, { e: [[1.2, 3.9]], s: [[-7.9, -6.7]], n: [[-8.4, -4.2]] });
  stairs('x', -CH, -6.0, 3.4, 0, LEDGE.top, 1.0, { supports: 0 });
  pegAt(-5.6, LEDGE.top, 5.4, 0x2456c4, Math.PI / 2);
  // colonnade along the ledge's outer edge
  for (let z = 3.0; z < 6.4; z += 1.1) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.3, 12), mats.plain);
    col.position.set(-8.15, LEDGE.top + 0.65, z);
    group.add(col);
  }
  B.add(-8.15, LEDGE.top + 1.4, 4.65, 0.36, 0.2, 3.5, tint(pick(CREAM)));

  // =================== UPPER LEFT terrace: tower with a teal dome ===================
  const UL = W.UL;
  platform(UL, { layers: 0, ivy: 12 });
  // the big stair climbs from the courtyard over the ledge up to the terrace
  stairs('x', -CH, -7.4, 1.9, 0, UL.top, 1.2, { supports: 3, floor: LEDGE.top });
  brickBox(B, -7.9, 1.9, 1.0, 1.3, LEDGE.top, UL.top - 0.02);
  B.add(-7.9, UL.top - 0.1, 1.9, 1.0, 0.2, 1.3, tint(pick(CREAM)));
  railRect(UL, { s: [[-8.4, -7.3]] });
  const kx = -7.2, kz = -3.0, kTop = UL.top + 3.6;
  tower(kx, kz, 2.0, UL.top - 0.2, kTop, 'none');
  for (const [ox, oz, w, d] of [[1.01, 0, 0.05, 0.26], [0, 1.01, 0.26, 0.05]]) {
    B.add(kx + ox, UL.top + 1.0, kz + oz, w, 0.55, d, dark());
    B.add(kx + ox, UL.top + 2.2, kz + oz, w, 0.4, d, dark());
  }
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.45, 24), mats.plain);
  drum.position.set(kx, kTop + 0.22, kz);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.64, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mats.teal);
  dome.position.set(kx, kTop + 0.44, kz);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 8), mats.gold);
  spire.position.set(kx, kTop + 1.3, kz);
  group.add(drum, dome, spire);
  addBanner(kx + 1.0, kTop - 0.4, kz, 1, 0, 0.55, 1.0);
  addBanner(kx, kTop - 0.4, kz + 1.0, 0, 1, 0.55, 1.0);
  // stone archway on the terrace, with lanterns on top
  for (const s of [-1, 1]) {
    brickBox(B, -5.8 + s * 0.95, -0.6, 0.45, 0.45, UL.top, UL.top + 1.6);
    B.add(-5.8 + s * 0.95, UL.top + 1.65, -0.6, 0.55, 0.1, 0.55, tint(0xe2ad48, 0.02));
    addLantern(-5.8 + s * 0.95, UL.top + 1.7, -0.6);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.13, 10, 24, Math.PI), mats.plain);
  arch.scale.z = 1.6;
  arch.position.set(-5.8, UL.top + 1.6, -0.6);
  group.add(arch);
  pegAt(-7.6, UL.top, 0.3, 0x2456c4, Math.PI / 2);
  pegAt(-5.0, UL.top, -3.2, 0xd42a2a, Math.PI / 4);
  B.add(-7.8, UL.top + 0.02, -1.0, 1.2, 0.06, 0.4, tint(0x6a9fb0));
  const ch1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.3), mats.channel);
  ch1.position.set(-7.8, UL.top + 0.06, -1.0);
  group.add(ch1);
  waterfalls.push({ x: UL.x0 - 0.02, y: UL.top + 0.05, z: -1.0, nx: -1, nz: 0, width: 0.3, len: 10 });
  rockIsland({ x0: UL.x0, x1: UL.x1, z0: UL.z0, z1: UL.z1, top: -1.6, thick: 1.2 }, 5);

  // =================== UPPER RIGHT: three-storey hall behind the courtyard ===================
  const UR = W.UR;
  platform(UR, { ivy: 12, layers: 7 });
  railRect(UR, { s: [[UR.x0, UR.x1]], w: [[UR.z0, UR.z1]], e: [[-6.6, -4.2]] });
  const hx0 = -0.4, hx1 = 3.0, hz0 = -8.0, hz1 = -5.0, f1 = 2.4, f2 = 4.8;
  // ground floor: open colonnade
  for (const x of [hx0 + 0.2, 0.9, 2.0, hx1 - 0.2]) for (const z of [hz1 - 0.2, hz0 + 0.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, f1, 12), mats.plain);
    col.position.set(x, f1 / 2, z);
    group.add(col);
  }
  brickRun(B, 'x', hx0, hx1, hz0 + 0.08, 0, f1, 0.16);
  B.add((hx0 + hx1) / 2, f1 + 0.12, (hz0 + hz1) / 2, hx1 - hx0 + 0.2, 0.24, hz1 - hz0 + 0.2, tint(0xead7b0));
  // first floor: walls with dark arched windows, open front with a railing
  brickRun(B, 'x', hx0, hx1, hz0 + 0.08, f1 + 0.24, f2, 0.16);
  brickRun(B, 'z', hz0 + 0.16, hz1, hx1 - 0.08, f1 + 0.24, f2, 0.16);
  brickRun(B, 'z', hz0 + 0.16, hz1 - 1.2, hx0 + 0.08, f1 + 0.24, f2, 0.16);
  for (const z of [-7.2, -6.0]) B.add(hx1 + 0.01, f1 + 1.3, z, 0.04, 0.7, 0.36, dark());
  railing('x', hx0, hx1, hz1 - 0.1, f1 + 0.24, [], false);
  B.add((hx0 + hx1) / 2, f2 + 0.12, -6.6, hx1 - hx0 + 0.2, 0.24, 3.0, tint(0xead7b0));
  // roof terrace with battlements and a small corner tower
  railing('x', hx0, hx1, hz1 - 0.1 - 0.4, f2 + 0.24, [], false);
  merlonRing(B, 2.4, -7.4, 1.2, f2 + 2.4);
  brickBox(B, 2.4, -7.4, 1.2, 1.2, f2 + 0.24, f2 + 2.4);
  B.add(3.01, f2 + 1.3, -7.4, 0.04, 0.5, 0.2, dark());
  // wooden awnings and a balcony
  for (const x of [0.4, 2.0]) B.add(x, f2 - 0.05, hz1 + 0.25, 1.1, 0.08, 0.6, tint(pick(WOOD)));
  B.add(hx1 + 0.4, f1 + 0.3, -6.6, 0.8, 0.12, 1.4, tint(pick(WOOD)));
  addLantern(hx0 + 0.1, f1 + 0.7, hz1 - 0.1);
  addLantern(hx1 - 0.1, f1 + 0.7, hz1 - 0.1);
  addLantern(hx0 + 0.1, f2 + 0.7, hz1 - 0.5);
  addBanner(0.6, f2 - 0.2, hz1 + 0.06, 0, 1, 0.42, 0.75);
  addBanner(hx1 + 0.06, f2 - 0.2, -5.6, 1, 0, 0.42, 0.75);
  pegAt(1.2, f2 + 0.24, -6.6, 0xd42a2a, 0);
  pegAt(2.0, f1 + 0.24, -6.0, 0x2456c4, 0);
  // stairs from the ground up to the first floor, then a ladder to the roof terrace
  stairs('z', -4.5, -7.6, -0.8, 0, f1, 0.7, { supports: 0 });
  for (const s of [-1, 1]) B.add(hx0 - 0.15, f2 - 1.1, -5.6 + s * 0.22, 0.07, 2.5, 0.07, tint(pick(WOOD)));
  for (let k = 0; k < 7; k++) B.add(hx0 - 0.15, f1 + 0.35 + k * 0.32, -5.6, 0.05, 0.05, 0.44, tint(pick(WOOD)));
  // the ancient tree: twisted double trunk, branches, roots draping over the edge, big canopy
  const tx = 3.6, tz = -5.4, t0 = 0; // grows at the hall's right side, roots over the edge
  const twist = (phase, r) => new THREE.CatmullRomCurve3(Array.from({ length: 7 }, (_, k) => {
    const a = phase + k * 0.9, h = k * 0.62;
    return new THREE.Vector3(tx + Math.cos(a) * r * (1 - k * 0.08), t0 + h, tz + Math.sin(a) * r * (1 - k * 0.08));
  }));
  for (const ph of [0, Math.PI]) {
    const m = new THREE.Mesh(new THREE.TubeGeometry(twist(ph, 0.24), 30, 0.3, 10), mats.bark);
    group.add(m);
  }
  const branchEnds = [];
  for (let k = 0; k < 5; k++) {
    const a = k * 1.3 + 0.4, len = range(0.9, 1.4), sy = t0 + 2.8 + k * 0.25;
    const end = new THREE.Vector3(tx + Math.cos(a) * len, sy + range(0.7, 1.3), tz + Math.sin(a) * len);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(tx, sy, tz),
      new THREE.Vector3(tx + Math.cos(a) * len * 0.5, sy + 0.2, tz + Math.sin(a) * len * 0.5), end);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.09, 6), mats.bark));
    branchEnds.push(end);
  }
  for (let k = 0; k < 6; k++) { // roots
    const a = k * 1.05 + 0.2, ex = tx + Math.cos(a) * 1.6, ez = tz + Math.sin(a) * 1.4;
    const overEdge = ex > CH - 0.3;
    const pts = [new THREE.Vector3(tx, t0 + 0.4, tz), new THREE.Vector3(tx + Math.cos(a) * 0.8, t0 + 0.05, tz + Math.sin(a) * 0.7),
      new THREE.Vector3(ex, t0 + 0.02, ez)];
    if (overEdge) pts.push(new THREE.Vector3(ex + Math.cos(a) * 0.3, t0 - 1.2, ez + Math.sin(a) * 0.3));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.07, 6), mats.bark));
  }
  for (const e of [...branchEnds, new THREE.Vector3(tx, t0 + 4.4, tz)]) {
    for (let i = 0; i < 8; i++) leaves.push({ x: e.x + range(-0.55, 0.55), y: e.y + range(-0.3, 0.5), z: e.z + range(-0.55, 0.55),
      s: range(0.45, 0.7), c: tint(pick([0x5f9a35, 0x6fae3c, 0x4f8a2e, 0x7dba45]), 0.08) });
  }
  for (let k = 0; k < 6; k++) strand(tx + range(-1.6, 1.6), t0 + 3.2, tz + range(-1.2, 1.2), 0, 0, range(0.8, 1.6)); // hanging vines
  B.add(3.6, 0.02, -1.6, 1.2, 0.06, 0.4, tint(0x6a9fb0));
  const ch2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.3), mats.channel);
  ch2.position.set(3.6, 0.06, -1.6);
  group.add(ch2);
  waterfalls.push({ x: CH + 0.02, y: 0.05, z: -1.6, nx: 1, nz: 0, width: 0.3, len: 8 });

  // =================== LOWER LEFT wing: lily pond, small tower ===================
  const LL = W.LL;
  const pool = { x0: -4.8, x1: LL.x1, z0: 7.8, z1: LL.z1, y: LL.top - 0.14 };
  const inPool = (x, z) => x > pool.x0 && x < pool.x1 && z > pool.z0 && z < pool.z1;
  platform(LL, { tile: (x, z) => (inPool(x, z) ? null : undefined), ivy: 10 });
  B.add((pool.x0 + pool.x1) / 2, LL.top - 0.6, (pool.z0 + pool.z1) / 2, pool.x1 - pool.x0, 0.2, pool.z1 - pool.z0, tint(0x2e5a5a, 0.02));
  for (const s of [0, 1]) { // stone rim, just inside the pool edge
    B.add((pool.x0 + pool.x1) / 2, LL.top + 0.02, s ? pool.z1 - 0.1 : pool.z0 + 0.1, pool.x1 - pool.x0, 0.14, 0.2, tint(pick(CREAM)));
    B.add(s ? pool.x1 - 0.1 : pool.x0 + 0.1, LL.top + 0.02, (pool.z0 + pool.z1) / 2, 0.2, 0.14, pool.z1 - pool.z0 - 0.4, tint(pick(CREAM)));
  }
  // stairs down from the mid ledge to this island
  stairs('z', LEDGE.z1, 9.6, -7.3, LEDGE.top, LL.top, 1.1, { supports: 2, floor: LL.top });
  railRect(LL, { n: [[-7.9, -6.7]], s: [[-4.8, -2.4]], e: [[7.6, 10.2]] });
  tower(-5.6, 9.5, 1.1, LL.top - 0.2, LL.top + 1.8);
  addBanner(-5.6, LL.top + 1.6, 10.07, 0, 1, 0.4, 0.68);
  pegAt(-5.4, LL.top, 7.3, 0xd42a2a, Math.PI);
  pegAt(-3.0, LL.top, 7.2, 0x2456c4, Math.PI / 4);
  waterfalls.push({ x: -3.6, y: LL.top - 0.02, z: LL.z1 + 0.02, nx: 0, nz: 1, width: 0.9, len: 6.5 });

  // =================== Build the instanced meshes ===================
  // Escher-like clusters of tall stone columns fill the two open side corners.
  function columnCluster(cx, cz, yTop, yBottom) {
    let best = null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      if (rand() < 0.2 && !(i === 0 && j === 0)) continue;
      const x = cx + i * 0.9 + range(-0.08, 0.08), z = cz + j * 0.9 + range(-0.08, 0.08);
      const top = yTop - (i === 0 && j === 0 ? 0 : range(0.4, 3.0)), bot = yBottom + range(0, 1.5);
      B.add(x, (top + bot) / 2, z, 0.8, top - bot, 0.8, tint(pick(SAND)));
      for (let y = bot + 0.9; y < top - 0.3; y += range(1.0, 1.6)) B.add(x, y, z, 0.88, 0.14, 0.88, tint(pick(CREAM)));
      B.add(x, top + 0.06, z, 0.9, 0.12, 0.9, tint(pick(CREAM)));
      if (!best || top > best[1]) best = [x, top, z];
      if (rand() < 0.5) strand(x + 0.42, top, z, 1, 0, range(0.6, 1.8));
      if (rand() < 0.5) strand(x, top, z + 0.42, 0, 1, range(0.6, 1.8));
      if (rand() < 0.35) bush(x, top + 0.1, z, 0.2, 5);
    }
    addLantern(best[0], best[1] + 0.12, best[2]);
    rockIsland({ x0: cx - 1.4, x1: cx + 1.4, z0: cz - 1.4, z1: cz + 1.4, top: yBottom + 0.6, thick: 0.6 }, 4);
    return best;
  }
  // =================== Filler scenery (not part of the board) ===================
  // Extra terraces, houses, towers and trees that fill the gaps so the castle reads as one big mass.
  const trunkGeo = new THREE.CylinderGeometry(0.07, 0.12, 1, 7);
  function smallTree(x, y, z, s = 1) {
    const t = new THREE.Mesh(trunkGeo, mats.bark);
    t.scale.set(s, 1.1 * s, s);
    t.position.set(x, y + 0.55 * s, z);
    group.add(t);
    for (let i = 0; i < 9; i++) leaves.push({ x: x + range(-0.45, 0.45) * s, y: y + (1.1 + range(-0.1, 0.6)) * s, z: z + range(-0.45, 0.45) * s,
      s: range(0.28, 0.42) * s, c: tint(pick([0x5f9a35, 0x6fae3c, 0x4f8a2e, 0x7dba45]), 0.08) });
  }
  function house(cx, cz, y, w, d, h, nx = 0, nz = 1) {
    brickBox(B, cx, cz, w, d, y - 0.1, y + h);
    const r = new THREE.Mesh(roofGeo, mats.roof);
    r.scale.set(w * 0.78, 0.8, d * 0.78);
    r.position.set(cx, y + h + 0.4, cz);
    group.add(r);
    B.add(cx + nx * (w / 2 + 0.01), y + 0.35, cz + nz * (d / 2 + 0.01), nz ? 0.32 : 0.04, 0.7, nx ? 0.32 : 0.04, dark());
    B.add(cx + nx * (w / 2 + 0.01) + nz * w * 0.3, y + h * 0.7, cz + nz * (d / 2 + 0.01) + nx * d * 0.3, nz ? 0.22 : 0.04, 0.26, nx ? 0.22 : 0.04, dark());
  }
  function garden(p, { trees = [], houses = [], rail = true, layers = 5 } = {}) {
    platform(p, { layers, ivy: 10 });
    if (rail) railRect(p, {});
    trees.forEach(([x, z, s]) => smallTree(x, p.top, z, s));
    houses.forEach(([x, z, w, d, h, nx, nz]) => house(x, z, p.top, w, d, h, nx, nz));
    for (let k = 0; k < 8; k++) bush(range(p.x0 + 0.4, p.x1 - 0.4), p.top, range(p.z0 + 0.4, p.z1 - 0.4), 0.25, 6);
    // foliage spilling over the corners
    for (const [x, z] of [[p.x0, p.z1], [p.x1, p.z1], [p.x1, p.z0]]) bush(x, p.top - 0.5, z, 0.45, 14);
  }
  // front-middle garden island below the courtyard
  const GF = { x0: -1.8, x1: 3.0, z0: 5.4, z1: 9.0, top: -6.2, thick: 1.0 };
  garden(GF, { trees: [[2.2, 6.1, 1.2], [-1.0, 8.3, 1.0], [2.4, 8.4, 0.8]], houses: [[0.4, 7.4, 1.6, 1.2, 1.1, 0, 1]] });
  addLantern(GF.x0 + 0.1, GF.top + 0.6, GF.z1 - 0.1);
  for (const x of [-1.2, 2.4]) B.add(x, (GF.top + -1.4) / 2, 4.9, 0.5, -1.4 - GF.top, 0.5, sand()); // pillars up to the courtyard
  // right terrace between the hall and the lower-right island
  const GR = { x0: CH, x1: 7.6, z0: -4.6, z1: -2.0, top: -1.4, thick: 1.0 };
  garden(GR, { trees: [[5.0, -2.9, 1.1]], houses: [] });
  tower(6.7, -3.4, 1.1, GR.top - 0.2, GR.top + 2.6);
  addBanner(7.27, GR.top + 2.3, -3.4, 1, 0, 0.4, 0.7);
  // big back wall with two tall towers behind the hall (extends the silhouette)
  const GB = { x0: -3.6, x1: 3.6, z0: -11.0, z1: -8.4, top: 1.2, thick: 1.6 };
  platform(GB, { layers: 6, ivy: 12 });
  tower(-2.5, -9.9, 1.5, GB.top - 0.2, GB.top + 6.4);
  tower(2.6, -9.8, 1.3, GB.top - 0.2, GB.top + 4.6);
  brickRun(B, 'x', -1.75, 1.95, -9.7, GB.top, GB.top + 2.8, 0.5);
  for (let x = -1.6; x < 1.9; x += 0.64) B.add(x, GB.top + 2.95, -9.7, 0.32, 0.3, 0.5, sand());
  for (const x of [-0.9, 0.9]) { B.add(x, GB.top + 1.8, -9.44, 0.3, 0.5, 0.04, dark()); }
  addBanner(-2.5, GB.top + 5.6, -9.13, 0, 1, 0.5, 0.95);
  addBanner(2.6, GB.top + 3.9, -9.13, 0, 1, 0.45, 0.8);
  for (let k = 0; k < 8; k++) strand(range(-1.6, 1.8), GB.top + 2.8, -9.44, 0, 1, range(0.8, 2.4));
  smallTree(-3.2, GB.top, -8.7, 1.0);
  // left-back terrace with a cottage (beside the upper-left terrace)
  const GL = { x0: -11.0, x1: -8.4, z0: -4.2, z1: -1.6, top: 0.6, thick: 1.0 };
  garden(GL, { trees: [[-10.3, -2.3, 1.1]], houses: [[-9.4, -3.4, 1.2, 1.0, 1.0, 1, 0]] });
  // hanging garden on the far left, below the mid ledge
  const GH = { x0: -11.0, x1: -8.4, z0: 2.0, z1: 5.8, top: -3.2, thick: 1.0 };
  garden(GH, { trees: [[-10.2, 2.9, 1.2], [-9.6, 4.9, 0.9]], houses: [[-10.1, 4.2, 1.0, 1.0, 0.9, 1, 0]] });
  // extra foliage clumps hanging from the main platforms
  for (const [x, y, z] of [[-4.2, 0, 4.2], [4.2, 0, 4.2], [-8.4, -1.6, 6.6], [9.0, -4.0, 4.2], [9.0, -4.0, -1.8], [-2.4, -4.6, 10.2], [-8.4, 3.0, 1.2]]) {
    bush(x, y - 0.4, z, 0.5, 16);
    for (let k = 0; k < 4; k++) strand(x + range(-0.4, 0.4), y - 0.1, z + range(-0.4, 0.4), 0, 0, range(1.0, 2.2));
  }
  // back-middle blocks behind the upper-left terrace: a bell tower and a stepped house
  const GC = { x0: -4.2, x1: -1.2, z0: -8.4, z1: -4.2, top: 2.0, thick: 2.2 };
  garden(GC, { trees: [[-1.8, -4.9, 0.9]], houses: [[-3.2, -6.6, 1.4, 1.6, 1.3, 1, 0]], layers: 6 });
  tower(-2.2, -7.6, 1.0, GC.top - 0.2, GC.top + 4.4);
  addBanner(-2.2, GC.top + 4.0, -7.08, 0, 1, 0.38, 0.7);
  const GD = { x0: -8.4, x1: -4.2, z0: -8.4, z1: -4.2, top: 3.4, thick: 2.4 };
  garden(GD, { trees: [[-5.0, -5.0, 1.2], [-7.6, -7.4, 1.0]], houses: [[-6.2, -6.8, 1.8, 1.6, 1.6, 0, 1]], layers: 6 });

  columnCluster(-9.9, -5.6, 6.5, -3.0);
  const rc = columnCluster(6.4, -6.2, 2.0, -5.5);
  waterfalls.push({ x: rc[0], y: rc[1] + 0.1, z: rc[2] + 0.45, nx: 0, nz: 1, width: 0.28, len: 7 });

  // =================== Build the instanced meshes ===================
  const d = new THREE.Object3D();
  group.add(B.build(mats.stone));
  const leafMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mats.leaf, leaves.length);
  leaves.forEach((l, i) => {
    d.position.set(l.x, l.y, l.z);
    d.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    d.scale.set(l.s, l.s * 0.8, l.s);
    d.updateMatrix();
    leafMesh.setMatrixAt(i, d.matrix);
    leafMesh.setColorAt(i, l.c);
  });
  leafMesh.castShadow = leafMesh.receiveShadow = true;
  group.add(leafMesh);

  // Box lanterns: gold base, glowing core, gold pyramid cap.
  const n = lanternSpots.length;
  const lBase = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.05, 0.26), mats.gold, n);
  const lCore = new THREE.InstancedMesh(new THREE.BoxGeometry(0.17, 0.24, 0.17), mats.glow, n);
  const capGeo = new THREE.ConeGeometry(0.19, 0.15, 4); capGeo.rotateY(Math.PI / 4);
  const lCap = new THREE.InstancedMesh(capGeo, mats.gold, n);
  const lBars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.24, 0.03), mats.gold, n * 4);
  lanternSpots.forEach((p, i) => {
    d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1);
    d.position.set(p.x, p.y + 0.025, p.z); d.updateMatrix(); lBase.setMatrixAt(i, d.matrix);
    d.position.set(p.x, p.y + 0.17, p.z); d.updateMatrix(); lCore.setMatrixAt(i, d.matrix);
    d.position.set(p.x, p.y + 0.36, p.z); d.updateMatrix(); lCap.setMatrixAt(i, d.matrix);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b], k) => {
      d.position.set(p.x + a * 0.095, p.y + 0.17, p.z + b * 0.095); d.updateMatrix(); lBars.setMatrixAt(i * 4 + k, d.matrix);
    });
  });
  group.add(lBase, lCore, lCap, lBars);

  // Loose floating rocks that bob gently.
  const fragMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), fragments.length);
  fragments.forEach((f, i) => fragMesh.setColorAt(i, tint(pick(ROCK), 0.1)));
  fragMesh.castShadow = true;
  group.add(fragMesh);

  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // wind: gust strength 0..1; wt: wind clock (runs faster in gusts) so banners flap harder.
  function update(t, wind = 0.2, wt = t) {
    const flap = 0.5 + 1.9 * wind;
    for (const b of banners) {
      const pos = b.geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const by = b.base[i * 3 + 1], bx = b.base[i * 3];
        pos.setZ(i, (Math.sin(wt * 2.1 + by * 5 + bx * 3 + b.phase) * 0.045 + 0.05 * wind) * flap * (-by / b.h));
      }
      pos.needsUpdate = true;
      b.geo.computeVertexNormals();
      b.em.position.z = (Math.sin(wt * 2.1 - b.h * 2.4 + b.phase) * 0.022 + 0.025 * wind) * flap + 0.045;
    }
    fragments.forEach((f, i) => {
      d.position.set(f.x, f.y + Math.sin(t * 0.6 + f.phase) * 0.18, f.z);
      d.rotation.set(f.phase, t * 0.1 + f.phase, 0.3);
      d.scale.setScalar(f.s);
      d.updateMatrix();
      fragMesh.setMatrixAt(i, d.matrix);
    });
    fragMesh.instanceMatrix.needsUpdate = true;
  }
  update(0);

  return { group, pathPoints: path, pedestalTop, pool, waterfalls, glowMaterial: mats.glow, update };
}
