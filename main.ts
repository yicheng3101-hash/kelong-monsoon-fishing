// Kelong Monsoon — entrypoint (Node 22, standard library only).
// Hands the game in: copies game/ and screenshots/ from beside this file to
// /output (MAKEFUN_OUTPUT_DIR stands in for /output outside the grader) and
// writes /output/dossier.json with buildDossier from vendor/makefun-game.ts,
// the kit's copy, unchanged.
//
// Play it: serve game/ with any static server, or open game/index.html in a
// desktop browser. No network requests; all art and sound are generated in
// code (canvas + WebAudio), so game/ is just index.html and four ES modules:
//   game/src/data.js   species, baits, shop stock, cast zones
//   game/src/audio.js  synthesised sound effects and rain
//   game/src/art.js    every pixel: sky, sea, kelong, fish, HUD, panels
//   game/src/game.js   state and rules: cast, bite, tension fight, shop, day

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: dossier text, at most 4 screenshots of 256 KiB each,
// and the game/ tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Kelong Monsoon: game/, screenshots/ and dossier.json written to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
