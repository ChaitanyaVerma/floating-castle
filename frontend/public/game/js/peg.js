// peg.js: the knight-style game pegs (the red player peg plus blue decorative ones).
import * as THREE from 'three';

const bodyProfile = [
  [0.0, 0.0], [0.3, 0.0], [0.32, 0.05], [0.29, 0.1], [0.2, 0.15], [0.16, 0.26],
  [0.2, 0.4], [0.21, 0.48], [0.17, 0.56], [0.1, 0.6], [0.0, 0.61],
].map(([r, y]) => new THREE.Vector2(r, y));
const bodyGeo = new THREE.LatheGeometry(bodyProfile, 28);
const helmetGeo = new THREE.SphereGeometry(0.17, 24, 16);
const visorGeo = new THREE.BoxGeometry(0.2, 0.035, 0.05);
const plumeGeo = new THREE.SphereGeometry(0.09, 14, 10);
plumeGeo.scale(0.6, 1.0, 1.6);
const beltGeo = new THREE.TorusGeometry(0.175, 0.025, 8, 28);
beltGeo.rotateX(Math.PI / 2);

const silver = new THREE.MeshStandardMaterial({ color: 0xdfe3ea, metalness: 0.85, roughness: 0.25 });
const gold = new THREE.MeshStandardMaterial({ color: 0xe0ab45, metalness: 0.8, roughness: 0.3 });
const visorMat = new THREE.MeshStandardMaterial({ color: 0x15151c, roughness: 0.5 });

// Builds a knight peg. Its local +Z is the direction it faces.
export function createPeg(hex) {
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: hex, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2,
    emissive: hex, emissiveIntensity: 0,
  });
  const inner = new THREE.Group(); // inner group is squashed and stretched during hops
  const body = new THREE.Mesh(bodyGeo, mat);
  const helmet = new THREE.Mesh(helmetGeo, silver);
  helmet.position.y = 0.72;
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 0.73, 0.155);
  const plume = new THREE.Mesh(plumeGeo, mat);
  plume.position.set(0, 0.91, -0.03);
  const belt = new THREE.Mesh(beltGeo, gold);
  belt.position.y = 0.3;
  inner.add(body, helmet, visor, plume, belt);
  inner.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  group.add(inner);
  group.userData = { inner, mat };
  return group;
}
