// main.js: sets up the renderer, camera, controls, post-processing and the frame loop.
// Floating Castle Dice Kingdom: a multi-level castle board game floating among the clouds.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createCastle } from './castle.js';
import { createDice } from './dice.js';
import { createPeg } from './peg.js';
import { createWater } from './water.js';
import { createSky, DAY_LENGTH } from './sky.js';
import { createNature } from './nature.js';
import { createGame } from './game.js';
import { createSplash } from './splash.js';
import { clamp, smoothstep } from './util.js';

// ---------- Renderer ----------
let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
// Soft image-based light made in code (RoomEnvironment), dimmed at night by sky.js.
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const FOV = 24; // narrow lens: close to the orthographic isometric look, still orbits naturally
const camera = new THREE.PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, 0.5, 1500);

// ---------- Scene contents ----------
const board = createCastle();
scene.add(board.group);
const pool = board.pool;
const water = createWater(pool.x1 - pool.x0, pool.z1 - pool.z0, pixelRatio);
water.mesh.position.set((pool.x0 + pool.x1) / 2, pool.y, (pool.z0 + pool.z1) / 2);
scene.add(water.mesh);
const sky = createSky(scene);
// Hide the sun disc while the mirror view renders, so the wavy water shows a controlled
// glint (from the shader) instead of a huge smeared sun image.
const reflectSuper = water.mesh.onBeforeRender;
water.mesh.onBeforeRender = function (...args) {
  const v = sky.sun.visible;
  sky.sun.visible = false;
  reflectSuper.apply(this, args);
  sky.sun.visible = v;
};
const decor = createNature(scene, board);
const dice = createDice(board.pedestalTop);
scene.add(dice.mesh);
const peg = createPeg(0xd42a2a);
scene.add(peg);

// The one warm point light above the centre dais (flares when the peg wins).
const daisLight = new THREE.PointLight(0xffb45e, 8, 0, 2);
daisLight.position.set(0, board.pedestalTop + 4.5, 1.0);
scene.add(daisLight);
let fanfare = 0;

// Droplets burst up wherever the peg lands (bigger on its last hop, golden at the goal).
const splash = createSplash();
scene.add(splash.points);
const game = createGame({
  dice, peg, path: board.pathPoints,
  onFanfare: () => { fanfare = 1; splash.burst(peg.position, 0xffd76a, 60, 1.7); },
  onLand: (p, last) => splash.burst(p, 0xa8dcff, last ? 28 : 14, last ? 1.25 : 0.8),
});

// Wind: one shared gust value (0 calm .. 1 strong) drives the water, lanterns, banners and
// clouds together. windClock runs faster during gusts so motion speeds up without jumping.
let windClock = 0;
function windAt(t) {
  const g = 0.5 + 0.5 * Math.sin(t * 0.29 + Math.sin(t * 0.11) * 1.7);
  return 0.12 + 0.88 * g * g * g;
}

// ---------- Camera + controls: slow automatic drift that resumes after the viewer lets go ----------
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, -0.2, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 25;
controls.maxDistance = 110;
controls.minPolarAngle = 0.3;
controls.maxPolarAngle = 1.45;
controls.rotateSpeed = 0.6;
controls.zoomSpeed = 0.8;
// 35 degrees down, three-quarter view, like the isometric reference.
const startSph = new THREE.Spherical(58, THREE.MathUtils.degToRad(55), Math.PI / 4);
camera.position.setFromSpherical(startSph).add(controls.target);
controls.update();

let interacting = false, releasedAt = -10, driftClock = 0;
controls.addEventListener('start', () => { interacting = true; });
controls.addEventListener('end', () => { interacting = false; releasedAt = clock.elapsedTime; });
const sph = new THREE.Spherical(), off = new THREE.Vector3();

function driftCamera(dt, t) {
  // Weight fades back in 3s after release, over 2.5s, so there is no jump.
  const w = interacting ? 0 : smoothstep(3, 5.5, t - releasedAt);
  if (w <= 0) return;
  driftClock += dt * w;
  // Velocities of slow sine sways: the camera rocks back and forth around the board.
  const dTheta = 0.5 * 0.075 * Math.cos(driftClock * 0.075) + 0.012;
  const dPhi = 0.06 * 0.11 * Math.cos(driftClock * 0.11);
  off.copy(camera.position).sub(controls.target);
  sph.setFromVector3(off);
  sph.theta += dTheta * dt * w;
  sph.phi = clamp(sph.phi + dPhi * dt * w, controls.minPolarAngle, controls.maxPolarAngle);
  off.setFromSpherical(sph);
  camera.position.copy(controls.target).add(off);
}

// ---------- Click the dice to throw it (a click is a press without dragging) ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let downAt = null;
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (ray.intersectObject(dice.mesh, true).length) game.requestThrow();
});

// ---------- Post-processing: bloom for lanterns, sun and glints ----------
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), 0.5, 0.55, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  // Keep the board framed on narrow (portrait) screens by widening the view.
  camera.fov = w / h < 1 ? FOV / Math.max(0.5, w / h) : FOV;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w, h);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(w, h);
  bloom.setSize(w * pixelRatio / 2, h * pixelRatio / 2);
  water.resize(w, h, pixelRatio);
}
window.addEventListener('resize', resize);
resize();

// ---------- Automatic quality: lower the pixel ratio if frames get slow ----------
let fpsFrames = 0, fpsTime = 0;
function adaptQuality(dt) {
  fpsFrames++; fpsTime += dt;
  if (fpsTime < 3) return;
  const fps = fpsFrames / fpsTime;
  fpsFrames = 0; fpsTime = 0;
  if (fps < 40 && pixelRatio > 0.75) { pixelRatio = Math.max(0.75, pixelRatio - 0.25); resize(); }
}

// ---------- Frame loop ----------
// Optional ?phase=0..1 starts at another time of day (0 sunrise, 0.25 noon, 0.5 sunset, 0.75 midnight).
const params = new URLSearchParams(location.search);
const startPhase = params.has('phase') ? parseFloat(params.get('phase')) : 0.28;
const clock = new THREE.Clock();

function frame(dt, t, draw = true) {
  const phase = (startPhase + t / DAY_LENGTH) % 1;

  const env = sky.update(phase, t, water);
  const wind = windAt(t);
  windClock += dt * (1 + 2.2 * wind);
  water.uniforms.time.value = t;
  water.uniforms.wind.value = wind;
  water.uniforms.windTime.value = windClock;
  decor.update(dt, t, env, water, wind);
  board.update(t, wind, windClock);
  splash.update(dt, wind);
  dice.update(dt, t);
  game.update(dt, t);

  fanfare = Math.max(0, fanfare - dt * 0.5);
  daisLight.intensity = (4 + 5 * env.night) * (1 + fanfare * 2.5);
  bloom.strength = 0.12 + 0.45 * env.night;
  bloom.threshold = 1.0 - 0.15 * env.night;

  driftCamera(dt, t);
  controls.update();
  if (draw) composer.render();
}

// Test hook: ?still=S simulates S seconds without drawing, renders one frame and stops.
// (Used for screenshots on machines without a GPU; normal viewing never uses it.)
if (params.has('still')) {
  const S = parseFloat(params.get('still'));
  let t = 0;
  for (; t < S; t += 1 / 30) frame(1 / 30, t, false);
  frame(1 / 30, t, true);
} else {
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    frame(dt, clock.elapsedTime);
    adaptQuality(dt);
  });
}
