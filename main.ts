// Lullock — hand-in program for the make.fun game bounty.
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with the dossier house's
// library (vendor/makefun-game.ts). Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output. Node 22 standard library only; nothing is
// installed and nothing reaches the network.

import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The caps of this bounty's gate: the dossier text cap, the screenshot
// caps (at most 4 images, each at most 256 KiB) and the game tree caps.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function handIn() {
  // Start from a clean output tree so a stale file can never leak in.
  // Clear the directory's contents, not the directory itself: /output is
  // owned by the grader, and removing it needs write access to its parent.
  mkdirSync(outDir, { recursive: true });
  for (const entry of readdirSync(outDir)) rmSync(join(outDir, entry), { recursive: true, force: true });

  // The whole app and the maker's screenshots, exactly as they sit here.
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

  // Build the dossier from the output tree itself, so the dossier the gate
  // rebuilds from /output matches this one byte for byte.
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  const gameFiles = countFiles(join(outDir, 'game'));
  console.log(`Lullock handed in: ${gameFiles} game files, dossier.json ${dossier.length} bytes.`);
}

function countFiles(dir) {
  let n = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      if (entry.isDirectory()) stack.push(join(current, entry.name));
      else if (entry.isFile()) n++;
    }
  }
  return n;
}

handIn();
