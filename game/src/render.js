// Lullock — everything the eye sees, drawn on one canvas.
// Soft shapes, warm light, slow drift. The scene is drawn bright first
// and a single dim veil is laid over it, so the darkening is always smooth.

import { PALETTE, SCENES } from './config.js';
import { mulberry32, range } from './rng.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

// Star field and drifting motes, seeded once per session so the sky is calm.
function makeSky(seed) {
  const rand = mulberry32(seed * 31 + 7);
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: rand(),
      y: rand() * 0.62,
      r: range(rand, 0.5, 1.6),
      twinkle: range(rand, 6, 18),
      offset: range(rand, 0, TAU),
    });
  }
  const motes = [];
  for (let i = 0; i < 26; i++) {
    motes.push({
      x: rand(),
      y: range(rand, 0.25, 0.9),
      r: range(rand, 1.2, 2.6),
      drift: range(rand, 4, 12),
      offset: range(rand, 0, TAU),
    });
  }
  return { stars, motes };
}

export class NightScene {
  constructor(seed) {
    this.sky = makeSky(seed);
    this.seed = seed;
  }

  dialGeometry(w, h) {
    const cx = w / 2;
    const cy = h * 0.52;
    const unit = Math.min(w, h);
    return {
      cx,
      cy,
      radii: [unit * 0.13, unit * 0.20, unit * 0.27],
    };
  }

  draw(ctx, view) {
    const { w, h, time, sceneIndex, dim } = view;
    const scene = SCENES[sceneIndex];
    this.drawSky(ctx, w, h, time);
    this.drawMoon(ctx, w, h, time);
    this.drawHills(ctx, w, h);
    this.drawGround(ctx, w, h, scene, time);
    if (view.phase === 'playing' || view.phase === 'between') {
      this.drawDial(ctx, view);
    }
    this.drawMotes(ctx, w, h, time, scene);
    if (view.phase === 'breathing' || view.phase === 'done') {
      this.drawBreathCircle(ctx, view);
    }
    // The dim veil: one smooth layer over everything, never a jump.
    const veil = (1 - dim) * 0.62;
    if (veil > 0.001) {
      ctx.fillStyle = `rgba(6, 10, 12, ${veil.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  drawSky(ctx, w, h, time) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (const star of this.sky.stars) {
      const tw = 0.45 + 0.35 * Math.sin(time / star.twinkle + star.offset);
      ctx.globalAlpha = tw;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x * w, star.y * h, star.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawMoon(ctx, w, h, time) {
    const mx = w * 0.82;
    const my = h * 0.16;
    const r = Math.min(w, h) * 0.055;
    const halo = ctx.createRadialGradient(mx, my, r * 0.4, mx, my, r * 3.2);
    halo.addColorStop(0, PALETTE.moonHalo);
    halo.addColorStop(1, 'rgba(243, 227, 184, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, r * 3.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, TAU);
    ctx.fill();
    // Two quiet craters, barely there.
    ctx.fillStyle = 'rgba(180, 160, 120, 0.35)';
    ctx.beginPath();
    ctx.arc(mx - r * 0.3, my - r * 0.15, r * 0.18, 0, TAU);
    ctx.arc(mx + r * 0.25, my + r * 0.3, r * 0.13, 0, TAU);
    ctx.fill();
  }

  drawHills(ctx, w, h) {
    const horizon = h * 0.78;
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    ctx.bezierCurveTo(w * 0.25, horizon - h * 0.07, w * 0.45, horizon + h * 0.02, w, horizon - h * 0.05);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.86);
    ctx.bezierCurveTo(w * 0.3, h * 0.80, w * 0.6, h * 0.90, w, h * 0.84);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  }

  drawGround(ctx, w, h, scene, time) {
    const base = h * 0.86;
    ctx.strokeStyle = 'rgba(143, 188, 159, 0.35)';
    ctx.lineWidth = 1.4;
    const rand = mulberry32(this.seed + scene.id.length * 97);
    const blades = scene.ground === 'sill' ? 0 : 42;
    for (let i = 0; i < blades; i++) {
      const x = rand() * w;
      const tall = range(rand, h * 0.02, h * 0.055);
      const sway = Math.sin(time / 3 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.quadraticCurveTo(x + sway, h - tall * 0.6, x + sway * 2, base - tall + h * 0.14);
      ctx.stroke();
    }
    if (scene.ground === 'sill') {
      // A quiet window sill: one warm line and a small potted sprig.
      ctx.strokeStyle = 'rgba(233, 220, 195, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.08, base);
      ctx.lineTo(w * 0.92, base);
      ctx.stroke();
      ctx.fillStyle = 'rgba(143, 188, 159, 0.5)';
      ctx.beginPath();
      ctx.ellipse(w * 0.14, base - 8, 10, 26, -0.3, 0, TAU);
      ctx.ellipse(w * 0.14, base - 8, 8, 20, 0.35, 0, TAU);
      ctx.fill();
    }
  }

  drawMotes(ctx, w, h, time, scene) {
    for (const mote of this.sky.motes) {
      const x = mote.x * w + Math.sin(time / mote.drift + mote.offset) * 14;
      const y = mote.y * h + Math.cos(time / (mote.drift * 1.3) + mote.offset) * 8;
      const glow = 0.25 + 0.25 * Math.sin(time / 2 + mote.offset * 3);
      ctx.globalAlpha = Math.max(0.08, glow);
      ctx.fillStyle = scene.light;
      ctx.beginPath();
      ctx.arc(x, y, mote.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawDial(ctx, view) {
    const { w, h, puzzle, sceneIndex, selectedRing, time } = view;
    const scene = SCENES[sceneIndex];
    const { cx, cy, radii } = this.dialGeometry(w, h);

    // A soft pool of light behind the dial so the rings read in the dark.
    const pool = ctx.createRadialGradient(cx, cy, 10, cx, cy, radii[2] * 1.35);
    pool.addColorStop(0, 'rgba(246, 193, 119, 0.10)');
    pool.addColorStop(1, 'rgba(246, 193, 119, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(cx, cy, radii[2] * 1.35, 0, TAU);
    ctx.fill();

    puzzle.rings.forEach((ring, ri) => {
      const radius = radii[ri];
      const isSelected = ri === selectedRing;
      // The ring itself.
      ctx.strokeStyle = isSelected ? PALETTE.ringLineSelected : PALETTE.ringLine;
      ctx.lineWidth = isSelected ? 2.5 : 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, TAU);
      ctx.stroke();
      // A warm halo while the ring glows after settling.
      if (ring.glow > 0.02) {
        ctx.globalAlpha = ring.glow * 0.35;
        ctx.strokeStyle = scene.light;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // Home marks: small arcs on the dial face, waiting.
      for (const light of ring.lights) {
        const a = light.homeDeg * DEG;
        const x = cx + Math.cos(a) * radius;
        const y = cy + Math.sin(a) * radius;
        ctx.fillStyle = light.settled ? scene.light : PALETTE.homeMark;
        ctx.globalAlpha = light.settled ? 0.95 : 0.55;
        ctx.beginPath();
        ctx.arc(x, y, light.settled ? 5 : 3.5, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      // The lights riding the ring.
      for (const light of ring.lights) {
        const a = (ring.angle + light.offsetDeg) * DEG;
        const x = cx + Math.cos(a) * radius;
        const y = cy + Math.sin(a) * radius;
        const pulse = light.settled
          ? 1
          : 0.75 + 0.25 * Math.sin(time * 1.4 + light.offsetDeg);
        const haloR = light.settled ? 16 : 11;
        const halo = ctx.createRadialGradient(x, y, 1, x, y, haloR);
        halo.addColorStop(0, scene.glow);
        halo.addColorStop(1, 'rgba(246, 193, 119, 0)');
        ctx.globalAlpha = pulse;
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, haloR, 0, TAU);
        ctx.fill();
        ctx.fillStyle = scene.light;
        ctx.beginPath();
        ctx.arc(x, y, light.settled ? 6.5 : 5, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    });

    // The hub: a small sleeping moon at the dial's centre.
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(20, 26, 32, 0.55)';
    ctx.beginPath();
    ctx.arc(cx + 4, cy - 2, 10, 0, TAU);
    ctx.fill();
  }

  drawBreathCircle(ctx, view) {
    const { w, h, breath } = view;
    const cx = w / 2;
    const cy = h * 0.46;
    const maxR = Math.min(w, h) * 0.26;
    const r = maxR * breath.radiusFraction;
    const halo = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.6);
    halo.addColorStop(0, 'rgba(246, 193, 119, 0.20)');
    halo.addColorStop(1, 'rgba(246, 193, 119, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.6, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(233, 220, 195, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = 'rgba(243, 227, 184, 0.9)';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, TAU);
    ctx.fill();
  }
}
