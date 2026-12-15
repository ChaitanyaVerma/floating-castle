// dice.js: the giant ivory dice with dark pips. It rests on the centre pedestal; when
// thrown it leaps up, tumbles, lands back on the pedestal showing the rolled face and glows.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { smoothstep, easeInOut, easeOutCubic, lerp } from './util.js';

const SIZE = 1.55;
// Which face normal carries which value (opposite faces add up to 7).
const FACES = { 1: [0, 1, 0], 6: [0, -1, 0], 2: [1, 0, 0], 5: [-1, 0, 0], 3: [0, 0, 1], 4: [0, 0, -1] };
const d = 0.4;
const LAYOUT = {
  1: [[0, 0]], 2: [[-d, -d], [d, d]], 3: [[-d, -d], [0, 0], [d, d]],
  4: [[-d, -d], [-d, d], [d, -d], [d, d]], 5: [[-d, -d], [-d, d], [0, 0], [d, -d], [d, d]],
  6: [[-d, -d], [-d, 0], [-d, d], [d, -d], [d, 0], [d, d]],
};
const UP = new THREE.Vector3(0, 1, 0);

export function createDice(daisTop) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xfbf7ee, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2,
    emissive: 0xffd49a, emissiveIntensity: 0,
  });
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(SIZE, SIZE, SIZE, 5, 0.22), mat);
  mesh.castShadow = true;

  // Pips: one InstancedMesh of flattened spheres sunk slightly into each face.
  const pipGeo = new THREE.SphereGeometry(0.135, 18, 10);
  pipGeo.scale(1, 1, 0.45);
  const pips = new THREE.InstancedMesh(pipGeo, new THREE.MeshStandardMaterial({ color: 0x1b1a26, roughness: 0.45 }), 21);
  const o = new THREE.Object3D();
  let k = 0;
  for (const v of [1, 2, 3, 4, 5, 6]) {
    const n = new THREE.Vector3(...FACES[v]);
    const u = (Math.abs(n.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).cross(n).normalize();
    const w = n.clone().cross(u);
    for (const [a, b] of LAYOUT[v]) {
      o.position.copy(n).multiplyScalar(SIZE / 2 - 0.008).addScaledVector(u, a).addScaledVector(w, b);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
      o.updateMatrix();
      pips.setMatrixAt(k++, o.matrix);
    }
  }
  mesh.add(pips);

  const landY = daisTop + SIZE / 2;
  const hoverY = landY; // the dice rests on the pedestal between throws
  mesh.position.set(0, hoverY, 0);

  const s = { state: 'idle', t: 0, value: 1, q0: new THREE.Quaternion(), qT: new THREE.Quaternion(),
    axis: new THREE.Vector3(), spin: 0, onLanded: null, onReady: null, swing: new THREE.Vector2() };
  const qa = new THREE.Quaternion(), qYaw = new THREE.Quaternion();

  // Start a throw that will end showing `value`.
  function roll(value, onLanded, onReady) {
    s.state = 'rolling'; s.t = 0; s.value = value; s.onLanded = onLanded; s.onReady = onReady;
    s.q0.copy(mesh.quaternion);
    s.axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    s.spin = Math.PI * (5 + Math.random() * 3);
    s.swing.set(Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.3);
    // Final orientation: rotate the face for `value` to point up, plus a random spin about Y.
    const n = new THREE.Vector3(...FACES[value]);
    qYaw.setFromAxisAngle(UP, Math.random() * Math.PI * 2);
    s.qT.setFromUnitVectors(n, UP).premultiply(qYaw);
  }

  function update(dt, time) {
    s.t += dt;
    if (s.state === 'idle') {
      mesh.position.set(0, landY, 0);
      mat.emissiveIntensity = 0.03 + 0.03 * Math.sin(time * 2);
    } else if (s.state === 'rolling') {
      const D = 1.7, u = Math.min(s.t / D, 1);
      // Tumble: spin quickly, slowing down, then settle into the target orientation.
      qa.setFromAxisAngle(s.axis, s.spin * easeOutCubic(Math.min(u / 0.8, 1))).multiply(s.q0);
      mesh.quaternion.copy(qa).slerp(s.qT, smoothstep(0.45, 0.85, u));
      let y;
      if (u < 0.72) { const k2 = u / 0.72; y = landY + Math.sin(Math.PI * k2) * 2.6; }
      else { const k2 = (u - 0.72) / 0.28; y = landY + Math.abs(Math.sin(Math.PI * k2 * 2)) * 0.2 * (1 - k2); }
      const sw = Math.sin(Math.PI * Math.min(u / 0.72, 1));
      mesh.position.set(s.swing.x * sw, y, s.swing.y * sw);
      if (u >= 1) { s.state = 'show'; s.t = 0; s.onLanded?.(s.value); }
    } else if (s.state === 'show') {
      mat.emissiveIntensity = 0.45 * Math.sin(Math.min(s.t / 1.0, 1) * Math.PI);
      if (s.t > 1.0) { s.state = 'rise'; s.t = 0; }
    } else if (s.state === 'rise') {
      s.state = 'idle'; s.t = 0; s.onReady?.(s.value);
    }
  }

  return { mesh, roll, update, isIdle: () => s.state === 'idle' };
}
