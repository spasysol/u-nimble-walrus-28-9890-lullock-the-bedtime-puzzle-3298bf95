# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/spasysol/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/spasysol/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is a calm wind-down puzzle for an adult who plays to switch off.
One session is one slow rotating dial across three quiet nights — the
Meadow, the Pond, and the Window. Turn each ring until every light rests
on its mark. As the lights come home, the scene gradually dims and the
soft night sound gradually quiets. When the last light is home, the
session closes on a short breathing cue — three slow breaths, in and out —
and then goodnight.

There is no score, no timer, no fail state, and no fast action. The whole
point is to feel unhurried.

## How to open and play

No install, no network. Serve the `game/` folder with any static server
and open `index.html` in desktop Chrome, for example:

```sh
cd game
python3 -m http.server 8000
```

then open <http://localhost:8000> in Chrome.

## Controls

- **Mouse / touch:** drag a ring to turn it. The dial turns slowly on
  purpose — it eases toward where you point it.
- **Keyboard:** `1`, `2`, `3` choose a ring; `←` / `→` (or `A` / `D`) turn
  the chosen ring a little at a time; hold to keep turning slowly.
- **Mouse wheel:** turns the chosen ring.
- `M` quiets the sound; `R` starts another night after goodnight.
- **Begin the night** button (or `Enter`) starts the session; sound
  starts only after you begin.

## How a session goes

1. **Settle in** — the title screen explains the night; nothing moves fast.
2. **Three nights** — each night is the same dial with new lights: guide
   the fireflies home in the Meadow, settle the lanterns on the Pond, tuck
   the last stars into place at the Window. A small moon marker fills in
   as each night falls asleep.
3. **Dim and quiet** — the light fades from full to a dim glow and the
   low pad and night air fade with it, smoothly, never in a jump.
4. **Breathe** — a circle grows as you breathe in, holds, and shrinks as
   you breathe out, three times.
5. **Goodnight** — the room is dark and quiet. Close the lid when ready.

## Files

- `game/index.html` — the page; `game/src/` holds one file per job:
  `config.js` (palette, nights, timings), `rng.js` (seeded random),
  `puzzle.js` (the slow dial), `render.js` (the night sky and dial),
  `audio.js` (WebAudio pad and chimes, generated live), `breath.js`
  (the closing breathing cue), `main.js` (the session arc and input).
- `screenshots/` — three real renders of the app: the title, a night
  half-dimmed, and the breathing cue.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json` with the dossier
  house's library (`vendor/makefun-game.ts`).
- `shots.json` — the three screenshot moments, as `?shot=` URLs.

## License

MIT — see `LICENSE`.
