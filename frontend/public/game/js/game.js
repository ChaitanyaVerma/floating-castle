// game.js: the game rules. Wait -> throw dice -> peg hops N squares -> repeat.
// At the centre the peg celebrates, then leaps back to the start corner.
import * as THREE from 'three';

const AUTO_THROW = 8;   // seconds without a click before the dice throws itself
const HOP = 0.36;       // seconds per square

export function createGame({ dice, peg, path, onFanfare, onLand }) {
  const s = { state: 'waiting', idle: AUTO_THROW - 3.5, index: 0, steps: 0, t: 0, from: new THREE.Vector3(), to: new THREE.Vector3() };
  peg.position.copy(path[0]);
  peg.rotation.y = -Math.PI / 2;
  const { inner, mat } = peg.userData;
  let faceTarget = -Math.PI / 2;

  function requestThrow() {
    if (s.state !== 'waiting' || !dice.isIdle()) return;
    s.state = 'rolling';
    const value = 1 + Math.floor(Math.random() * 6);
    dice.roll(value, null, (v) => startMove(v));
  }

  function startMove(n) {
    s.steps = Math.min(n, path.length - 1 - s.index); // a roll past the centre stops on the centre
    s.state = 'moving';
    nextHop();
  }
  function nextHop() {
    s.t = 0;
    s.from.copy(path[s.index]);
    s.to.copy(path[s.index + 1]);
    faceTarget = Math.atan2(s.to.x - s.from.x, s.to.z - s.from.z);
  }

  function update(dt, time) {
    s.t += dt;
    // Turn smoothly toward the hop direction.
    let dr = faceTarget - peg.rotation.y;
    dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    peg.rotation.y += dr * Math.min(1, dt * 10);

    if (s.state === 'waiting') {
      s.idle += dt;
      inner.scale.set(1, 1 + Math.sin(time * 3) * 0.015, 1); // idle "breathing"
      if (s.idle > AUTO_THROW) requestThrow();
    } else if (s.state === 'moving') {
      const u = Math.min(s.t / HOP, 1);
      const h = 0.45 + Math.max(0, s.to.y - s.from.y);
      peg.position.lerpVectors(s.from, s.to, u);
      peg.position.y += Math.sin(Math.PI * u) * h;
      const squash = u < 0.15 ? 1 - (0.15 - u) * 1.2 : u > 0.85 ? 1 - (u - 0.85) * 1.2 : 1.06;
      inner.scale.set(2 - squash, squash, 2 - squash);
      if (u >= 1) {
        s.index++; s.steps--;
        onLand?.(path[s.index], s.steps === 0);
        if (s.steps > 0) nextHop();
        else if (s.index === path.length - 1) { s.state = 'celebrate'; s.t = 0; onFanfare?.(); }
        else { s.state = 'waiting'; s.idle = 0; inner.scale.set(1, 1, 1); }
      }
    } else if (s.state === 'celebrate') {
      // Three happy jumps with a spin and a glow pulse; rings spread across the pond.
      const D = 2.4, u = Math.min(s.t / D, 1);
      const j = (u * 3) % 1;
      peg.position.y = path[path.length - 1].y + Math.sin(Math.PI * j) * 0.7;
      peg.rotation.y += dt * 9;
      faceTarget = peg.rotation.y;
      mat.emissiveIntensity = 0.9 * Math.sin(Math.PI * u);
      inner.scale.set(1, 1, 1);
      if (u >= 1) { s.state = 'return'; s.t = 0; s.from.copy(peg.position); mat.emissiveIntensity = 0; }
    } else if (s.state === 'return') {
      // One big arcing leap back to the start square.
      const D = 2.2, u = Math.min(s.t / D, 1), e = u * u * (3 - 2 * u);
      peg.position.lerpVectors(s.from, path[0], e);
      peg.position.y += Math.sin(Math.PI * e) * 5.0;
      peg.rotation.y += dt * 4 * (1 - u);
      faceTarget = -Math.PI / 2;
      if (u >= 1) {
        s.index = 0; s.state = 'waiting'; s.idle = AUTO_THROW - 2.5;
        onLand?.(path[0], true);
      }
    }
  }

  return { update, requestThrow };
}
