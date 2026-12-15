// sky.js: sky dome, sun, moon, stars, and the lights. One update() drives the whole
// day -> sunset -> night -> dawn loop and returns factors other parts use.
import * as THREE from 'three';
import { sampleStops, stops, smoothstep } from './util.js';

export const DAY_LENGTH = 120; // seconds for a full day-night loop

// Colour stops keyed by the sun's elevation (-1 = midnight, 0 = horizon, 1 = noon).
const SKY_TOP = stops([[-1, 0x040817], [-0.25, 0x081130], [-0.04, 0x2b2c66], [0.1, 0x6f8fc8], [0.35, 0x8db4e2], [1, 0x86b0e0]]);
const SKY_HOR = stops([[-1, 0x0c1430], [-0.25, 0x172048], [-0.04, 0x9a5878], [0.06, 0xffb37a], [0.25, 0xf4e2c8], [0.45, 0xe6ebf1], [1, 0xeceff3]]);
const SUN_COL = stops([[-0.06, 0x000000], [0.0, 0xff5a1e], [0.12, 0xffa65e], [0.35, 0xfff0d8], [1, 0xfff6e8]]);
const WATER_DEEP = stops([[-1, 0x020814], [-0.1, 0x06192a], [0.1, 0x123c4c], [1, 0x0f4656]]);
const WATER_SHALLOW = stops([[-1, 0x04121e], [-0.1, 0x0b2a38], [0.1, 0x2d7180], [1, 0x2f8a8e]]);

export function createSky(scene) {
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3() }, sunColor: { value: new THREE.Color() },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec3 top, horizon, sunDir, sunColor;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 c = h > 0.0 ? mix(horizon, top, pow(smoothstep(0.0, 1.0, h), 0.55)) : mix(horizon, top * 0.6 + horizon * 0.4, smoothstep(0.0, -0.6, h) * 0.5);
        float s = max(dot(d, sunDir), 0.0);
        c += sunColor * (pow(s, 8.0) * 0.12 + pow(s, 120.0) * 0.6);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(420, 48, 24), skyMat);
  dome.renderOrder = -10;
  scene.add(dome);

  // Stars: points on the upper sky, twinkling, visible only at night.
  const N = 1400, sp = new Float32Array(N * 3), sr = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.04, Math.random() - 0.5).normalize().multiplyScalar(380);
    sp.set([v.x, v.y, v.z], i * 3);
    sr[i] = Math.random();
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  sg.setAttribute('seed', new THREE.BufferAttribute(sr, 1));
  const starMat = new THREE.ShaderMaterial({
    uniforms: { night: { value: 0 }, time: { value: 0 } },
    vertexShader: /* glsl */`
      attribute float seed; uniform float time; varying float vA;
      void main() {
        vA = (0.55 + 0.45 * sin(time * (1.0 + seed * 3.0) + seed * 40.0)) * (0.4 + seed * 0.6);
        gl_PointSize = 1.5 + seed * 2.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float night; varying float vA;
      void main() { float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA * night;
        gl_FragColor = vec4(vec3(1.0, 0.95, 0.85) * 1.6, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const stars = new THREE.Points(sg, starMat);
  scene.add(stars);

  const sun = new THREE.Mesh(new THREE.SphereGeometry(11, 24, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
  moon.material.color.setRGB(2.2, 2.25, 2.4);
  scene.add(sun, moon);

  // Lights: one shadow-casting directional light (sun by day, moon by night) + sky fill.
  const dir = new THREE.DirectionalLight(0xffffff, 2.5);
  dir.castShadow = true;
  dir.shadow.mapSize.set(2048, 2048);
  Object.assign(dir.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 130 });
  dir.shadow.bias = -0.0004;
  dir.shadow.normalBias = 0.03;
  scene.add(dir, dir.target);
  const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x3a2a1c, 0.8);
  scene.add(hemi);

  scene.fog = new THREE.Fog(0x000000, 150, 340);
  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3();
  const tmp = new THREE.Color();

  // phase 0 = sunrise, 0.25 = noon, 0.5 = sunset, 0.75 = midnight
  function update(phase, time, water) {
    const a = phase * Math.PI * 2;
    sunDir.set(Math.cos(a) * 0.7, Math.sin(a) * 0.8, 0.6).normalize();
    moonDir.set(-Math.cos(a) * 0.6, -Math.sin(a), 0.6).normalize();
    const e = sunDir.y; // sun elevation
    const day = smoothstep(-0.15, 0.25, e);
    const night = 1 - smoothstep(-0.25, 0.02, e);

    sampleStops(SKY_TOP, e, skyMat.uniforms.top.value);
    sampleStops(SKY_HOR, e, skyMat.uniforms.horizon.value);
    sampleStops(SUN_COL, e, skyMat.uniforms.sunColor.value);
    skyMat.uniforms.sunDir.value.copy(sunDir);
    scene.fog.color.copy(skyMat.uniforms.horizon.value);

    sun.position.copy(sunDir).multiplyScalar(360);
    sun.material.color.copy(skyMat.uniforms.sunColor.value).multiplyScalar(2.2);
    sun.visible = e > -0.08;
    moon.position.copy(moonDir).multiplyScalar(360);
    moon.visible = moonDir.y > -0.05;
    starMat.uniforms.night.value = night;
    starMat.uniforms.time.value = time;

    // The directional light follows whichever of sun/moon is up.
    const useSun = e > 0;
    const sunI = 3.4 * smoothstep(-0.02, 0.15, e);
    const moonI = 0.6 * smoothstep(0.0, 0.2, -e);
    dir.position.copy(useSun ? sunDir : moonDir).multiplyScalar(60);
    if (useSun) dir.color.copy(skyMat.uniforms.sunColor.value); else dir.color.setRGB(0.6, 0.7, 1.0);
    dir.intensity = useSun ? sunI : moonI;
    hemi.color.copy(skyMat.uniforms.top.value).lerp(skyMat.uniforms.horizon.value, 0.5).lerp(tmp.set(0xffffff), 0.25);
    hemi.groundColor.set(0x3a2a1c);
    hemi.intensity = 0.25 + 0.4 * day;
    scene.environmentIntensity = 0.05 + 0.2 * day;

    sampleStops(WATER_DEEP, e, water.uniforms.deepColor.value);
    sampleStops(WATER_SHALLOW, e, water.uniforms.shallowColor.value);
    water.uniforms.sunDir.value.copy(useSun ? sunDir : moonDir);
    if (useSun) water.uniforms.sunColor.value.copy(skyMat.uniforms.sunColor.value).multiplyScalar(smoothstep(0, 0.1, e));
    else water.uniforms.sunColor.value.setRGB(0.5, 0.55, 0.7).multiplyScalar(smoothstep(0, 0.2, -e));

    return { day, night, e };
  }

  return { update, sun };
}
