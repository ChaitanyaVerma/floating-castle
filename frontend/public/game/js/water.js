// water.js: the pond surface. It is a three.js Reflector (a real mirror render of the
// scene) with a custom shader that adds waves, ripple rings, fresnel and a sun glint.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

const MAX_RIPPLES = 16;

const WaterShader = {
  name: 'PondWater',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    time: { value: 0 },
    wind: { value: 0 },      // gust strength 0..1
    windTime: { value: 0 },  // clock that runs faster during gusts
    sunDir: { value: new THREE.Vector3(0, 1, 0) },
    sunColor: { value: new THREE.Color(1, 1, 1) },
    deepColor: { value: new THREE.Color(0x0e3b4a) },
    shallowColor: { value: new THREE.Color(0x2f7f86) },
    // xy = position on the water (x,z), z = start time, w = strength
    ripples: { value: Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -100, 0)) },
  },
  vertexShader: /* glsl */`
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorld;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorld = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float time, wind, windTime;
    uniform vec3 sunDir, sunColor, deepColor, shallowColor;
    uniform vec4 ripples[${MAX_RIPPLES}];
    varying vec4 vUv;
    varying vec3 vWorld;
    #include <logdepthbuf_pars_fragment>

    // One travelling sine wave: returns its slope (gradient) at p.
    vec2 wave(vec2 p, vec2 dir, float amp, float freq, float speed) {
      return amp * freq * cos(dot(dir, p) * freq + time * speed) * dir;
    }

    // Slope of the water surface: a few gentle waves plus expanding ripple rings.
    vec2 surfaceSlope(vec2 p) {
      vec2 g = vec2(0.0);
      g += wave(p, normalize(vec2(1.0, 0.3)), 0.020, 1.3, 1.1);
      g += wave(p, normalize(vec2(-0.4, 1.0)), 0.014, 1.9, 1.3);
      g += wave(p, normalize(vec2(0.7, -0.7)), 0.006, 4.3, 2.4);
      g += wave(p, normalize(vec2(-0.9, -0.2)), 0.004, 6.1, 3.1);
      g *= 1.0 + 1.6 * wind;
      // Gusts add short choppy waves that run downwind (+x), the way the lanterns lean.
      vec2 wd = normalize(vec2(1.0, 0.25));
      g += wind * 0.010 * 7.5 * cos(dot(wd, p) * 7.5 - windTime * 3.0) * wd;
      g += wind * 0.006 * 12.0 * cos(dot(wd.yx * vec2(-0.6, 1.0) + wd, p) * 12.0 - windTime * 4.2) * wd;
      for (int i = 0; i < ${MAX_RIPPLES}; i++) {
        vec4 r = ripples[i];
        float age = time - r.z;
        if (age < 0.0 || age > 3.5) continue;
        vec2 dv = p - r.xy;
        float d = length(dv) + 1e-4;
        float x = d - age * 0.9;                 // distance from the ring front
        float env = exp(-x * x * 7.0) * (1.0 - age / 3.5) * r.w / (1.0 + d * 0.6);
        float k = 15.0;
        float dh = env * (k * cos(k * x) - 14.0 * x * sin(k * x));
        g += 0.010 * dh * dv / d;
      }
      return g;
    }

    void main() {
      #include <logdepthbuf_fragment>
      vec2 g = surfaceSlope(vWorld.xz);
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
      vec3 V = normalize(cameraPosition - vWorld);
      float ndv = max(dot(n, V), 0.0);
      float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);

      // Distorted mirror reflection.
      vec4 uv = vUv;
      uv.xy += n.xz * 0.2 * uv.w;
      vec3 refl = texture2DProj(tDiffuse, uv).rgb * vec3(0.62, 0.76, 0.86);

      // Water body colour: lighter when looking straight down, deeper at grazing angles.
      vec3 body = mix(deepColor, shallowColor, ndv * 0.6);
      float reflW = clamp(0.22 + fres * 0.9, 0.0, 1.0);
      vec3 col = mix(body, refl, reflW);

      // Sun / moon glint.
      vec3 H = normalize(sunDir + V);
      col += sunColor * pow(max(dot(n, H), 0.0), 900.0) * 0.9;

      float alpha = mix(0.8, 1.0, fres);
      gl_FragColor = vec4(col * color, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export function createWater(width, depth, pixelRatio) {
  const scale = 0.5; // reflection texture at half resolution for speed
  const w = new Reflector(new THREE.PlaneGeometry(width, depth), {
    clipBias: 0.003,
    textureWidth: window.innerWidth * pixelRatio * scale,
    textureHeight: window.innerHeight * pixelRatio * scale,
    color: 0xffffff,
    shader: WaterShader,
    multisample: 4,
  });
  w.rotation.x = -Math.PI / 2;
  w.material.transparent = true;
  w.renderOrder = 1;
  const u = w.material.uniforms;
  let slot = 0;

  return {
    mesh: w,
    uniforms: u,
    addRipple(x, z, strength, time) {
      u.ripples.value[slot].set(x, z, time, strength);
      slot = (slot + 1) % MAX_RIPPLES;
    },
    resize(width, height, pr) { w.getRenderTarget().setSize(width * pr * scale, height * pr * scale); },
  };
}
