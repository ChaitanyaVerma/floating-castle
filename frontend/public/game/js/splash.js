// splash.js: small bursts of glowing droplets thrown up where the peg lands.
// One Points object with a fixed pool of particles, animated on the CPU (cheap: 160 points).
import * as THREE from 'three';

const MAX = 160, GRAVITY = 7;

export function createSplash() {
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), life = new Float32Array(MAX);
  const vel = new Float32Array(MAX * 3), age = new Float32Array(MAX).fill(99), dur = new Float32Array(MAX).fill(1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('life', new THREE.BufferAttribute(life, 1)); // 1 = just born, 0 = gone
  const mat = new THREE.ShaderMaterial({
    uniforms: { scale: { value: 1 } },
    vertexShader: /* glsl */`
      attribute vec3 color; attribute float life; uniform float scale; varying vec3 vC; varying float vL;
      void main() {
        vC = color; vL = life;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = scale * (0.35 + 0.65 * life) * 720.0 / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vC; varying float vL;
      void main() {
        float a = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)) * vL;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vC, a);
      }`,
    transparent: true, depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  let next = 0;
  const c = new THREE.Color();

  // Throws `count` droplets up and outward from point p. `power` scales their speed.
  function burst(p, hex, count = 14, power = 1) {
    for (let k = 0; k < count; k++) {
      const i = next; next = (next + 1) % MAX;
      const a = Math.random() * Math.PI * 2, r = (0.6 + Math.random() * 0.9) * power;
      pos.set([p.x + Math.cos(a) * 0.15, p.y + 0.05, p.z + Math.sin(a) * 0.15], i * 3);
      vel.set([Math.cos(a) * r, (1.6 + Math.random() * 1.6) * power, Math.sin(a) * r], i * 3);
      c.set(hex).offsetHSL(0, 0, Math.random() * 0.2);
      col.set([c.r, c.g, c.b], i * 3);
      age[i] = 0; dur[i] = 0.5 + Math.random() * 0.4;
    }
  }

  // `wind` (0..1) pushes airborne droplets sideways, the same way it pushes the lanterns.
  function update(dt, wind) {
    mat.uniforms.scale.value = window.innerHeight / 1080;
    for (let i = 0; i < MAX; i++) {
      if (age[i] >= dur[i]) { life[i] = 0; continue; }
      age[i] += dt;
      vel[i * 3 + 1] -= GRAVITY * dt;
      pos[i * 3] += (vel[i * 3] + wind * 1.5) * dt;
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      life[i] = Math.max(0, 1 - age[i] / dur[i]);
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.attributes.life.needsUpdate = true;
  }

  return { points, burst, update };
}
