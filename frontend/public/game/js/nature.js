// nature.js: soft things around the castle: clouds and a cloud sea, sky lanterns,
// fireflies, waterfall sheets, and the lily pond (pads, flowers, stones, little lanterns).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rand, range, GLSL_NOISE } from './util.js';

// Lily pad: a disc with a notch, slightly cupped, lighter in the middle.
function padGeometry() {
  const g = new THREE.CircleGeometry(1, 28, 0.3, Math.PI * 2 - 0.6);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getZ(i));
    p.setY(i, r * r * 0.05);
    const c = new THREE.Color(0x3f8a2f).lerp(new THREE.Color(0x86c25a), (1 - r) * 0.6);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// Water-lily flower: two rings of pointed petals merged into one geometry.
function flowerGeometry() {
  const parts = [];
  for (const [count, tilt, len, rot] of [[8, 0.55, 0.26, 0], [6, 0.95, 0.2, 0.3]]) {
    for (let i = 0; i < count; i++) {
      const p = new THREE.SphereGeometry(1, 10, 6);
      p.scale(0.07, 0.03, len / 2);
      p.translate(0, 0, len / 2);
      p.rotateX(-tilt);
      p.rotateY((i / count) * Math.PI * 2 + rot);
      parts.push(p);
    }
  }
  return mergeGeometries(parts);
}

// Paper lantern: lathe body with dark caps and thin ribs.
function paperLantern(glowMat, capMat) {
  const pts = [[0.1, -0.3], [0.2, -0.24], [0.25, -0.1], [0.26, 0], [0.25, 0.1], [0.2, 0.24], [0.1, 0.3]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 20), glowMat));
  const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14), capMat);
  capT.position.y = 0.31;
  const capB = capT.clone(); capB.position.y = -0.31;
  g.add(capT, capB);
  for (const y of [-0.15, 0, 0.15]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(y === 0 ? 0.262 : 0.24, 0.007, 4, 24), capMat);
    rib.rotation.x = Math.PI / 2; rib.position.y = y;
    g.add(rib);
  }
  return g;
}

export function createNature(scene, castle) {
  const group = new THREE.Group();
  scene.add(group);
  const o = new THREE.Object3D();

  // ---------- Puffy clouds drifting around and below the castle ----------
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xc8d2e6, emissiveIntensity: 0.25 });
  const puffGeo = new THREE.IcosahedronGeometry(1, 3);
  const clouds = [];
  const cloudSpots = [
    [-16, -9, 4], [14, -11, -6], [-6, -13, 14], [8, -10, 12], [20, -4, 6], [-22, -6, -8],
    [0, -14, -4], [-12, 2, -22], [16, 4, -20], [26, -12, -14], [-26, -13, 10], [4, -6, -26],
  ];
  const puffs = [];
  cloudSpots.forEach(([x, y, z], ci) => {
    const n = 7 + Math.floor(rand() * 6), size = range(1.6, 2.8);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      puffs.push({ ci, ox: Math.cos(a) * size * range(0.6, 1.4) + range(-0.6, 0.6), oy: range(-0.2, 0.8) * size * 0.5,
        oz: Math.sin(a) * size * range(0.3, 0.7), s: size * range(0.55, 0.95) });
    }
    puffs.push({ ci, ox: 0, oy: size * 0.45, oz: 0, s: size * 1.05 });
    clouds.push({ x, y, z, speed: range(0.15, 0.35) });
  });
  const cloudMesh = new THREE.InstancedMesh(puffGeo, cloudMat, puffs.length);
  cloudMesh.receiveShadow = true;
  group.add(cloudMesh);

  // A soft cloud sea far below that fades into the distance.
  const seaMat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, light: { value: new THREE.Color(1, 1, 1) }, shade: { value: new THREE.Color(0.7, 0.75, 0.85) } },
    vertexShader: /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform float time; uniform vec3 light, shade; varying vec3 vW;
      ${GLSL_NOISE}
      void main() {
        vec2 p = vW.xz * 0.035 + vec2(time * 0.006, time * 0.003);
        float n = fbm(p) * 0.7 + fbm(p * 2.7 + 3.1) * 0.3;
        float a = smoothstep(0.32, 0.62, n);
        float fade = 1.0 - smoothstep(60.0, 190.0, length(vW.xz));
        gl_FragColor = vec4(mix(shade, light, smoothstep(0.4, 0.8, n)), a * 0.85 * fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -19;
  group.add(sea);

  // ---------- Glowing paper lanterns: floating in the air and on the pond ----------
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffc27a, emissive: 0xff8a2a, emissiveIntensity: 2, roughness: 0.8, side: THREE.DoubleSide });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x6a1b14, roughness: 0.6 });
  const floaters = [];
  const lights = [];
  const skySpots = [[-20, 6, 2], [12, -1, -7], [-6, 4, -14], [14, -5, 10], [-18, -6, -12], [16, 7, -2], [-2, -11, 22]];
  skySpots.forEach(([x, y, z], i) => {
    const l = paperLantern(lanternMat, capMat);
    l.scale.setScalar(1.6);
    l.position.set(x, y, z);
    if (i < 2) { const pl = new THREE.PointLight(0xffa24a, 8, 0, 2); pl.userData.k = 2.5; l.add(pl); lights.push(pl); }
    group.add(l);
    floaters.push({ l, x, y, z, phase: rand() * 6, water: false });
  });
  const pool = castle.pool;
  const raftMat = new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.9 });
  for (const [fx, fz] of [[0.3, 0.35], [0.75, 0.6]]) {
    const g = new THREE.Group();
    const raft = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 6), raftMat);
    const l = paperLantern(lanternMat, capMat);
    l.scale.setScalar(0.55);
    l.position.y = 0.2;
    const pl = new THREE.PointLight(0xffa24a, 3, 0, 2);
    pl.userData.k = 0.6;
    pl.position.y = 0.25;
    g.add(raft, l, pl);
    lights.push(pl);
    const x = pool.x0 + (pool.x1 - pool.x0) * fx, z = pool.z0 + (pool.z1 - pool.z0) * fz;
    g.position.set(x, pool.y + 0.02, z);
    group.add(g);
    floaters.push({ l: g, x, y: pool.y + 0.02, z, phase: rand() * 6, water: true });
  }

  // ---------- Lily pads, flowers and mossy stones in the pond ----------
  const padMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
  const pads = [];
  const padSpots = [[0.24, 0.3, 0.3], [0.5, 0.18, 0.26], [0.76, 0.35, 0.28], [0.26, 0.74, 0.25], [0.55, 0.84, 0.23], [0.78, 0.72, 0.26]];
  const padMesh = new THREE.InstancedMesh(padGeometry(), padMat, padSpots.length);
  const fGeo = flowerGeometry();
  const flowerMats = [
    new THREE.MeshStandardMaterial({ color: 0xff8fb4, roughness: 0.5, emissive: 0x3a0a18 }),
    new THREE.MeshStandardMaterial({ color: 0xfff4f0, roughness: 0.5, emissive: 0x201818 }),
  ];
  const centreMat = new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0x6a4a00, roughness: 0.6 });
  padSpots.forEach(([fx, fz, r], i) => {
    const p = { x: pool.x0 + (pool.x1 - pool.x0) * fx, z: pool.z0 + (pool.z1 - pool.z0) * fz, r, rot: rand() * 6, phase: rand() * 6, flower: null };
    if (i % 2 === 0) {
      const f = new THREE.Group();
      f.add(new THREE.Mesh(fGeo, flowerMats[i % 4 === 0 ? 0 : 1]));
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6), centreMat);
      c.position.y = 0.04;
      f.add(c);
      f.scale.setScalar(0.55);
      group.add(f);
      p.flower = f;
    }
    pads.push(p);
  });
  group.add(padMesh);

  const stoneGeo = new THREE.DodecahedronGeometry(1, 1);
  const stoneSpots = [];
  for (let i = 0; i < 34; i++) {
    const side = i % 4, t = rand();
    const x = side < 2 ? pool.x0 + (pool.x1 - pool.x0) * t : side === 2 ? pool.x0 + 0.05 : pool.x1 - 0.05;
    const z = side >= 2 ? pool.z0 + (pool.z1 - pool.z0) * t : side === 0 ? pool.z0 + 0.05 : pool.z1 - 0.05;
    stoneSpots.push([x, z, range(0.1, 0.2)]);
  }
  const stones = new THREE.InstancedMesh(stoneGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), stoneSpots.length);
  stoneSpots.forEach(([x, z, s], i) => {
    o.position.set(x, pool.y + 0.02, z);
    o.rotation.set(rand(), rand() * 6, rand());
    o.scale.set(s * 1.2, s * 0.7, s);
    o.updateMatrix();
    stones.setMatrixAt(i, o.matrix);
    stones.setColorAt(i, new THREE.Color(rand() < 0.4 ? 0x6f9a42 : 0x8f8d86).offsetHSL(0, 0, range(-0.08, 0.06)));
  });
  stones.castShadow = true;
  group.add(stones);

  // ---------- Waterfalls: curved sheets that thin out as they fall into the sky ----------
  const fallMat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, bright: { value: 1 } },
    vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float time, bright; varying vec2 vUv;
      ${GLSL_NOISE}
      void main() {
        float s1 = vnoise(vec2(vUv.x * 14.0, vUv.y * 4.0 + time * 3.0));
        float s2 = vnoise(vec2(vUv.x * 30.0, vUv.y * 9.0 + time * 5.0));
        float a = smoothstep(0.35, 0.85, s1 * 0.6 + s2 * 0.5);
        float edge = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
        float fade = smoothstep(0.0, 0.45, vUv.y);
        vec3 c = mix(vec3(0.45, 0.75, 0.9), vec3(1.0), a) * bright;
        gl_FragColor = vec4(c, (0.55 + 0.4 * a) * edge * fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  for (const w of castle.waterfalls) {
    const geo = new THREE.PlaneGeometry(w.width, 1, 1, 24);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = 0.5 - p.getY(i); // 0 at the lip, 1 at the bottom
      p.setXYZ(i, p.getX(i) * (1 + v * 0.8), -v * w.len, 0.08 + Math.sqrt(v) * 0.9);
    }
    const sheet = new THREE.Mesh(geo, fallMat);
    sheet.position.set(w.x, w.y, w.z);
    sheet.rotation.y = Math.atan2(w.nx, w.nz);
    sheet.renderOrder = 3;
    group.add(sheet);
  }

  // ---------- Fireflies: glowing points that come out at night ----------
  const FN = 90, fp = new Float32Array(FN * 3), fs = new Float32Array(FN);
  for (let i = 0; i < FN; i++) {
    const a = rand() * Math.PI * 2, r = range(2, 13);
    fp.set([Math.cos(a) * r, range(-3, 6), Math.sin(a) * r], i * 3);
    fs[i] = rand();
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  fg.setAttribute('seed', new THREE.BufferAttribute(fs, 1));
  const flyMat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, night: { value: 0 }, scale: { value: 1 } },
    vertexShader: /* glsl */`
      attribute float seed; uniform float time, scale; varying float vA;
      void main() {
        vec3 p = position;
        float t = time * (0.25 + seed * 0.3) + seed * 30.0;
        p += vec3(sin(t * 1.3) * 0.9, sin(t * 2.1) * 0.35, cos(t * 1.1) * 0.9);
        vA = pow(0.5 + 0.5 * sin(time * (1.5 + seed * 2.0) + seed * 17.0), 3.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = scale * (10.0 + seed * 8.0) / -mv.z * 40.0;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float night; varying float vA;
      void main() { float d = length(gl_PointCoord - 0.5); float a = pow(smoothstep(0.5, 0.0, d), 3.0);
        gl_FragColor = vec4(vec3(1.0, 0.85, 0.35) * 3.0, a * vA * night); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const flies = new THREE.Points(fg, flyMat);
  flies.renderOrder = 4;
  group.add(flies);

  // ---------- Per-frame animation ----------
  let rippleTimer = 0;
  const night = new THREE.Color(0.32, 0.36, 0.52), dayC = new THREE.Color(1, 1, 1);
  function update(dt, t, env, water, wind = 0.2) {
    lanternMat.emissiveIntensity = 1.4 + 2.6 * env.night;
    castle.glowMaterial.emissiveIntensity = 1.2 + 2.8 * env.night;
    for (const l of lights) l.intensity = l.userData.k * (2 + 7 * env.night) * (0.92 + 0.08 * Math.sin(t * 7 + l.id));
    cloudMat.color.copy(night).lerp(dayC, env.day);
    cloudMat.emissiveIntensity = 0.08 + 0.2 * env.day;
    seaMat.uniforms.time.value = t;
    seaMat.uniforms.light.value.copy(night).lerp(dayC, env.day);
    seaMat.uniforms.shade.value.copy(night).multiplyScalar(0.6).lerp(new THREE.Color(0.72, 0.77, 0.86), env.day);
    fallMat.uniforms.time.value = t;
    fallMat.uniforms.bright.value = 0.35 + 0.65 * env.day;
    flyMat.uniforms.time.value = t;
    flyMat.uniforms.night.value = env.night;
    flyMat.uniforms.scale.value = window.innerHeight / 1080;

    // Clouds drift slowly sideways and wrap around.
    clouds.forEach((c) => { c.x += c.speed * (1 + 3 * wind) * dt; if (c.x > 34) c.x = -34; });
    puffs.forEach((p, i) => {
      const c = clouds[p.ci];
      o.position.set(c.x + p.ox, c.y + p.oy + Math.sin(t * 0.3 + p.ci) * 0.15, c.z + p.oz);
      o.rotation.set(0, 0, 0);
      o.scale.set(p.s, p.s * 0.62, p.s);
      o.updateMatrix();
      cloudMesh.setMatrixAt(i, o.matrix);
    });
    cloudMesh.instanceMatrix.needsUpdate = true;

    pads.forEach((p, i) => {
      const x = p.x + Math.sin(t * 0.2 + p.phase) * 0.06, z = p.z + Math.cos(t * 0.17 + p.phase) * 0.06;
      o.position.set(x, pool.y + 0.012, z);
      o.rotation.set(0, p.rot + Math.sin(t * 0.1 + p.phase) * 0.4, 0);
      o.scale.setScalar(p.r);
      o.updateMatrix();
      padMesh.setMatrixAt(i, o.matrix);
      if (p.flower) { p.flower.position.set(x, pool.y + 0.03, z); p.flower.rotation.y = o.rotation.y; }
    });
    padMesh.instanceMatrix.needsUpdate = true;
    floaters.forEach((f) => {
      // Gusts push every lantern downwind (+x) and lean it over; f.push lags a little so it eases.
      f.push = (f.push ?? wind) + (wind - (f.push ?? wind)) * Math.min(1, dt * 1.5);
      const sway = 1 + 2 * f.push;
      if (f.water) {
        f.l.position.set(f.x + Math.sin(t * 0.25 + f.phase) * 0.1 + f.push * 0.3, f.y + Math.sin(t * 1.2 + f.phase) * 0.01 * sway, f.z);
        f.l.rotation.set(Math.sin(t * 0.7 + f.phase) * 0.04 * sway, f.phase, -f.push * 0.22 + Math.cos(t * 1.9 + f.phase) * 0.04 * sway);
      } else {
        f.l.position.set(f.x + Math.sin(t * 0.13 + f.phase) * 0.8 + f.push * 1.6, f.y + Math.sin(t * 0.5 + f.phase) * 0.6, f.z + Math.cos(t * 0.11 + f.phase) * 0.8);
        f.l.rotation.set(Math.sin(t * 0.7 + f.phase) * 0.06 * sway, f.phase, -f.push * 0.38 + Math.cos(t * 1.6 + f.phase) * 0.07 * sway);
      }
    });

    // Pads, lanterns and the overflow keep making ripple rings on the pond.
    rippleTimer += dt;
    if (rippleTimer > 0.9) {
      rippleTimer = 0;
      const p = pads[Math.floor(rand() * pads.length)];
      water.addRipple(p.x, p.z, 0.5, t);
      const f = floaters[floaters.length - 1 - Math.floor(rand() * 2)];
      water.addRipple(f.l.position.x, f.l.position.z, 0.4, t);
    }
  }

  return { update };
}
