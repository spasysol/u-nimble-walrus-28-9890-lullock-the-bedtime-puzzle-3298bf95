// Lullock — the slow dial puzzle itself.
// One dial, three rings. Each ring carries small lights; fixed glowing marks
// wait on the dial face. Turn a ring until every light rests on its mark.
// Nothing here hurries: the dial eases toward where the player points it,
// and a light that drifts close to home settles in softly on its own.

import { HOME_TOLERANCE_DEG, EASE_DEG_PER_SEC, RING_COUNT, LIGHTS_PER_RING } from './config.js';
import { mulberry32, range, shuffled } from './rng.js';

function angleDistance(a, b) {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

function angleLerp(current, target, maxStep) {
  const d = angleDistance(target, current);
  if (Math.abs(d) <= maxStep) return target;
  return current + Math.sign(d) * maxStep;
}

// One ring: its lights sit at fixed offsets on the ring, and the ring turns.
export class DialRing {
  constructor(radius, lights, angle) {
    this.radius = radius;
    this.lights = lights; // [{ offsetDeg, homeDeg, settled }]
    this.angle = angle; // where the ring is now
    this.target = angle; // where the player is turning it to
    this.glow = 0; // brief warm glow after the ring settles, 0..1
  }

  settledCount() {
    let n = 0;
    for (const light of this.lights) if (light.settled) n++;
    return n;
  }

  isSettled() {
    return this.settledCount() === this.lights.length;
  }

  // Move the ring toward its target, never faster than the gentle pace.
  // Returns the lights that snapped home on this step.
  step(dtSeconds) {
    const maxStep = EASE_DEG_PER_SEC * dtSeconds;
    this.angle = angleLerp(this.angle, this.target, maxStep);
    if (this.glow > 0) this.glow = Math.max(0, this.glow - dtSeconds / 2.5);
    const newly = [];
    for (const light of this.lights) {
      if (light.settled) continue;
      const at = this.angle + light.offsetDeg;
      if (Math.abs(angleDistance(at, light.homeDeg)) <= HOME_TOLERANCE_DEG) {
        light.settled = true;
        // Ease the ring so the light sits exactly on its mark.
        this.target = this.angle + angleDistance(light.homeDeg, at);
        newly.push(light);
      }
    }
    if (this.isSettled() && this.glow <= 0) this.glow = 1;
    return newly;
  }
}

export class DialPuzzle {
  constructor(seed, sceneIndex) {
    this.seed = seed;
    this.sceneIndex = sceneIndex;
    const rand = mulberry32(seed * 7919 + sceneIndex * 104729 + 13);
    this.rings = [];
    // Home marks spread around the dial so no two rings share a target line.
    const homeSlots = shuffled(rand, [15, 55, 95, 135, 175, 215, 255, 295, 335]);
    let slot = 0;
    for (let r = 0; r < RING_COUNT; r++) {
      const lights = [];
      for (let l = 0; l < LIGHTS_PER_RING; l++) {
        const offsetDeg = range(rand, 0, 360);
        lights.push({ offsetDeg, homeDeg: homeSlots[slot++], settled: false });
      }
      const startAngle = range(rand, -160, 160);
      this.rings.push(new DialRing(0, lights, startAngle));
    }
    this.settledLights = 0;
    this.totalLights = RING_COUNT * LIGHTS_PER_RING;
  }

  // The player asks a ring to turn by this many degrees.
  turnRing(index, deltaDeg) {
    const ring = this.rings[index];
    if (!ring) return;
    ring.target += deltaDeg;
  }

  // Dragging: point the ring at an absolute dial angle.
  pointRing(index, angleDeg) {
    const ring = this.rings[index];
    if (!ring) return;
    ring.target = angleDeg - ring.lights[0].offsetDeg;
  }

  step(dtSeconds) {
    const newly = [];
    for (const ring of this.rings) newly.push(...ring.step(dtSeconds));
    this.settledLights = this.rings.reduce((n, ring) => n + ring.settledCount(), 0);
    return newly;
  }

  isSettled() {
    return this.settledLights >= this.totalLights;
  }

  settledFraction() {
    return this.settledLights / this.totalLights;
  }

  // For the play screenshot: settle a few lights ahead of time.
  settleFirst(count) {
    let left = count;
    for (const ring of this.rings) {
      for (const light of ring.lights) {
        if (left <= 0) break;
        light.settled = true;
        ring.angle = light.homeDeg - light.offsetDeg;
        ring.target = ring.angle;
        left--;
      }
      if (left <= 0) break;
    }
    this.settledLights = this.rings.reduce((n, ring) => n + ring.settledCount(), 0);
  }
}
