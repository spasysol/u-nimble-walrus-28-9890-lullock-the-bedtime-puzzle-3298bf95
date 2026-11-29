// Lullock — the session itself: title, three slow nights, breathing, goodnight.
// One session, one arc: settle in, turn the dial gently, watch the room dim
// and the sound quiet, then breathe, then sleep. No score, no timer, no fail.

import { SCENES, DIM_END, KEY_NUDGE_DEG, KEY_HOLD_DEG_PER_SEC, BETWEEN_SCENES_SEC, BEFORE_BREATH_SEC, SHOTS } from './config.js';
import { DialPuzzle } from './puzzle.js';
import { NightSound } from './audio.js';
import { NightScene } from './render.js';
import { BreathCue } from './breath.js';

const $ = (id) => document.getElementById(id);

const params = new URLSearchParams(window.location.search);
const SEED = Number(params.get('seed') || 1) || 1;
const SHOT = SHOTS[params.get('shot') || ''] || null;

const canvas = $('stage');
const ctx = canvas.getContext('2d');

const sound = new NightSound();
const scene = new NightScene(SEED);
const breath = new BreathCue();

let phase = 'title'; // title | playing | between | breathing | done
let sceneIndex = 0;
let puzzle = new DialPuzzle(SEED, 0);
let selectedRing = 1; // the middle ring, easiest to reach
let dim = 1; // 1 = full light, DIM_END = the dimmest the night gets
let betweenT = 0;
let beforeBreathT = 0;
let time = 0;
let lastStamp = 0;

// --- input state -----------------------------------------------------------
const keysHeld = new Set();
let dragging = null; // { ring, lastAngle }
let pointerAngle = 0;

function dialCenter() {
  const rect = canvas.getBoundingClientRect();
  const { cx, cy, radii } = scene.dialGeometry(rect.width, rect.height);
  return { cx, cy, radii, rect };
}

function angleOf(clientX, clientY) {
  const { cx, cy, rect } = dialCenter();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (clientX - rect.left) * scaleX;
  const y = (clientY - rect.top) * scaleY;
  const g = scene.dialGeometry(canvas.width, canvas.height);
  return Math.atan2(y - g.cy, x - g.cx) * 180 / Math.PI;
}

function nearestRing(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const g = scene.dialGeometry(canvas.width, canvas.height);
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (clientX - rect.left) * scaleX;
  const y = (clientY - rect.top) * scaleY;
  const dist = Math.hypot(x - g.cx, y - g.cy);
  let best = 0;
  let bestD = Infinity;
  g.radii.forEach((r, i) => {
    const d = Math.abs(dist - r);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return bestD < 46 ? best : -1;
}

// --- session flow ----------------------------------------------------------
function sessionProgress() {
  if (phase === 'breathing' || phase === 'done') return 1;
  if (phase === 'between') return (sceneIndex + 1) / SCENES.length;
  return (sceneIndex + puzzle.settledFraction()) / SCENES.length;
}

function dimTarget() {
  return 1 - (1 - DIM_END) * sessionProgress();
}

function begin() {
  if (phase !== 'title') return;
  sound.begin();
  phase = 'playing';
  $('title-card').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('hint').classList.remove('hidden');
  updateHud();
  toast(`${SCENES[0].name} — ${SCENES[0].line}`);
}

function nextScene() {
  sceneIndex++;
  if (sceneIndex >= SCENES.length) {
    phase = 'breathing';
    beforeBreathT = BEFORE_BREATH_SEC;
    $('hud').classList.add('hidden');
    $('hint').classList.add('hidden');
    $('breath-wrap').classList.remove('hidden');
    toast('The house is quiet now.');
    return;
  }
  puzzle = new DialPuzzle(SEED, sceneIndex);
  selectedRing = 1;
  phase = 'playing';
  updateHud();
  toast(`${SCENES[sceneIndex].name} — ${SCENES[sceneIndex].line}`);
}

function restart() {
  sceneIndex = 0;
  puzzle = new DialPuzzle(SEED, 0);
  selectedRing = 1;
  breath.round = 0;
  breath.phaseIndex = 0;
  breath.phaseT = 0;
  breath.done = false;
  phase = 'playing';
  $('done-card').classList.add('hidden');
  $('breath-wrap').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('hint').classList.remove('hidden');
  updateHud();
  toast(`${SCENES[0].name} — ${SCENES[0].line}`);
}

// --- on-screen words -------------------------------------------------------
let toastTimer = 0;
function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.remove('hidden');
  el.classList.add('show');
  toastTimer = 4;
}

function updateHud() {
  const s = SCENES[sceneIndex];
  $('scene-name').textContent = s.name;
  $('scene-line').textContent = s.line;
  const moons = $('moons').children;
  for (let i = 0; i < moons.length; i++) {
    moons[i].classList.toggle('lit', i < sceneIndex);
    moons[i].classList.toggle('now', i === sceneIndex);
  }
  $('hint').textContent =
    'Drag a ring to turn it · or choose a ring with 1 2 3 and turn it with ← → · M quiets the sound';
}

// --- events ----------------------------------------------------------------
$('begin').addEventListener('click', begin);
$('mute').addEventListener('click', () => {
  sound.setMuted(!sound.muted);
  $('mute').textContent = sound.muted ? 'sound off' : 'sound on';
  $('mute').classList.toggle('off', sound.muted);
});
$('again').addEventListener('click', restart);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    if (phase === 'title') {
      e.preventDefault();
      begin();
    } else if (phase === 'done') {
      restart();
    }
    return;
  }
  if (e.key === 'm' || e.key === 'M') {
    sound.setMuted(!sound.muted);
    $('mute').textContent = sound.muted ? 'sound off' : 'sound on';
    return;
  }
  if ((e.key === 'r' || e.key === 'R') && phase === 'done') {
    restart();
    return;
  }
  if (phase !== 'playing') return;
  if (e.key === '1' || e.key === '2' || e.key === '3') {
    selectedRing = Number(e.key) - 1;
    return;
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'a' || e.key === 'A' || e.key === 'd' || e.key === 'D') {
    e.preventDefault();
    const dir = e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' ? -1 : 1;
    if (!e.repeat) puzzle.turnRing(selectedRing, dir * KEY_NUDGE_DEG);
    keysHeld.add(e.key);
  }
});

window.addEventListener('keyup', (e) => keysHeld.delete(e.key));

canvas.addEventListener('pointerdown', (e) => {
  if (phase !== 'playing') return;
  const ring = nearestRing(e.clientX, e.clientY);
  if (ring < 0) return;
  selectedRing = ring;
  dragging = { ring, lastAngle: angleOf(e.clientX, e.clientY) };
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragging || phase !== 'playing') return;
  const a = angleOf(e.clientX, e.clientY);
  let delta = a - dragging.lastAngle;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  puzzle.turnRing(dragging.ring, delta);
  dragging.lastAngle = a;
  pointerAngle = a;
});

canvas.addEventListener('pointerup', () => {
  dragging = null;
});

canvas.addEventListener('wheel', (e) => {
  if (phase !== 'playing') return;
  e.preventDefault();
  puzzle.turnRing(selectedRing, Math.sign(e.deltaY) * -2);
}, { passive: false });

// --- shot mode: jump straight to a photographed moment ---------------------
function applyShot() {
  if (!SHOT) return;
  if (SHOT.phase === 'playing') {
    $('title-card').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('hint').classList.remove('hidden');
    sceneIndex = SHOT.scene;
    puzzle = new DialPuzzle(SEED, sceneIndex);
    puzzle.settleFirst(SHOT.settledLights);
    phase = 'playing';
    dim = dimTarget();
    updateHud();
    toast(`${SCENES[sceneIndex].name} — ${SCENES[sceneIndex].line}`);
  } else if (SHOT.phase === 'breathing') {
    $('title-card').classList.add('hidden');
    $('breath-wrap').classList.remove('hidden');
    sceneIndex = SCENES.length - 1;
    phase = 'breathing';
    breath.jumpTo(SHOT.breathRound, SHOT.breathPhase, SHOT.breathT);
    dim = DIM_END;
    updateBreathText();
  }
}

// --- loop ------------------------------------------------------------------
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function updateBreathText() {
  $('breath-label').textContent = breath.done ? 'goodnight' : breath.label;
  $('breath-round').textContent = breath.done ? '' : breath.roundLabel;
}

function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000 || 0.016);
  lastStamp = stamp;
  time += dt;

  // Held arrow keys keep turning, slowly.
  if (phase === 'playing') {
    let dir = 0;
    if (keysHeld.has('ArrowLeft') || keysHeld.has('a') || keysHeld.has('A')) dir -= 1;
    if (keysHeld.has('ArrowRight') || keysHeld.has('d') || keysHeld.has('D')) dir += 1;
    if (dir !== 0) puzzle.turnRing(selectedRing, dir * KEY_HOLD_DEG_PER_SEC * dt);
  }

  if (phase === 'playing') {
    const newly = puzzle.step(dt);
    if (newly.length > 0) {
      const ringSettled = puzzle.rings.some((r) => r.isSettled() && r.glow > 0.9);
      if (ringSettled) sound.chime();
    }
    if (puzzle.isSettled()) {
      sound.sceneBell();
      phase = 'between';
      betweenT = BETWEEN_SCENES_SEC;
      toast(
        sceneIndex === SCENES.length - 1
          ? 'The last light is home.'
          : `${SCENES[sceneIndex].name} is asleep.`
      );
    }
  } else if (phase === 'between') {
    puzzle.step(dt);
    betweenT -= dt;
    if (betweenT <= 0) nextScene();
  } else if (phase === 'breathing') {
    if (beforeBreathT > 0) {
      beforeBreathT -= dt;
    } else {
      const wasDone = breath.done;
      breath.step(dt);
      updateBreathText();
      if (breath.done && !wasDone) {
        phase = 'done';
        $('breath-wrap').classList.add('hidden');
        $('done-card').classList.remove('hidden');
      }
    }
  }

  // The light and the sound follow the session down, slowly.
  const target = dimTarget();
  dim += (target - dim) * Math.min(1, dt * 0.45);
  sound.setQuietness(sessionProgress());

  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) $('toast').classList.remove('show');
  }

  const w = window.innerWidth;
  const h = window.innerHeight;
  scene.draw(ctx, {
    w,
    h,
    time,
    sceneIndex: Math.min(sceneIndex, SCENES.length - 1),
    dim,
    puzzle,
    selectedRing,
    breath,
    phase,
  });

  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
resize();
applyShot();
requestAnimationFrame(frame);
