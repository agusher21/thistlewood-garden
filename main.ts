// Thistlewood Garden — the hand-in program.
// Copies the game and its screenshots to the output directory and writes dossier.json with the
// vendored make.fun library, at the caps this bounty's scorer uses. Node 22, standard library only:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it first with `node serve.ts` (it serves game/ at http://localhost:8080).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The bounty's own limits: 160 KiB of source text in the dossier, four screenshots of 256 KiB,
// 993 entries and 48 MiB under game/, and paths no longer than 1,000 bytes.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(OUTPUT, { recursive: true });
cpSync(join(HERE, 'game'), join(OUTPUT, 'game'), { recursive: true });
if (existsSync(join(HERE, 'screenshots'))) {
  mkdirSync(join(OUTPUT, 'screenshots'), { recursive: true });
  cpSync(join(HERE, 'screenshots'), join(OUTPUT, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(OUTPUT, 'dossier.json'), buildDossier(OUTPUT, CAPS));
  console.log(`dossier written: ${join(OUTPUT, 'dossier.json')}`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: the dossier was refused: ${error.message}`);
  process.exitCode = 1;
}
