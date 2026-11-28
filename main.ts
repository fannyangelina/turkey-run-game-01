// Turkey Run — the hand-in program (Node 22, standard library only).
//
// The game itself is plain static files under game/ (game/index.html and
// its ES modules, no libraries, no network requests). This program hands
// the entry in: it copies game/ and screenshots/ from beside this file
// into the output directory and writes dossier.json there, the summary
// the judge reads, built by the vendored make.fun library.
//
// Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// In the grader MAKEFUN_OUTPUT_DIR is unset and /output is used instead.
// The program runs twice and both runs must write the same bytes, so it
// does nothing time- or random-dependent: a plain copy plus the dossier.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Caps from the scorer's gate: at most 4 screenshots of 256 KiB, at most
// 993 files / 48 MiB under game/, paths under 1000 bytes, dossier text
// capped at 160 KiB. buildDossier enforces them while writing.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
