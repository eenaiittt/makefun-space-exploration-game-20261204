// Starlight Cartographer, a make.fun best-space-exploration-game entry
// (Node 22, standard library only). The game is this directory's game/
// folder, plain static files a desktop browser loads offline (game/index.html
// and its ES modules, no library and no network request), and this program
// hands it in: it copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json with the vendored make.fun
// library's buildDossier. Run it with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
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

// The caps the gate applies to this bounty: the dossier text cap, at most
// 4 screenshots of at most 256 KiB each, and game/ within 993 entries and
// 48 MiB. buildDossier refuses anything over them, so a local run fails
// here first, before the entry is ever submitted.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function describeShots(dir: string): string[] {
  const found: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) return ['screenshots/ is missing'];
  let images = 0;
  for (const name of readdirSync(shotsDir).sort()) {
    if (name.startsWith('.')) continue;
    const path = join(shotsDir, name);
    if (!lstatSync(path).isFile()) {
      found.push(`screenshots/${name} is not a file`);
      continue;
    }
    const bytes = lstatSync(path).size;
    if (bytes > 262144) found.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
    const head = readFileSync(path).subarray(0, 3);
    const png = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
    const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!png && !jpeg) found.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    else images += 1;
  }
  if (images === 0) found.push('screenshots/ holds no image: the first is the cover');
  if (found.length === 0) found.push('screenshots/ looks fine');
  return found;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of describeShots(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}
