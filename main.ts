// Lantern Ice Curling Club — entry packager.
//
// Copies the static game and its screenshots into the output directory and
// writes the make.fun dossier for exactly those bytes. Run with Node 22+:
//   node main.ts                      (writes to /output)
//   MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const started = Date.now();

function log(step: string, detail: string): void {
  console.log(`[lantern-ice] ${step.padEnd(11)} ${detail}`);
}

function requireDir(path: string, label: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error(`missing ${label} directory: ${path}`);
  }
}

function countFiles(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = countFiles(full);
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(full).size;
    }
  }
  return { files, bytes };
}

const gameSrc = join(here, 'game');
const shotsSrc = join(here, 'screenshots');
requireDir(gameSrc, 'game');
requireDir(shotsSrc, 'screenshots');
if (!existsSync(join(gameSrc, 'index.html'))) {
  throw new Error('game/index.html not found — the rink has no door');
}
const shotNames = readdirSync(shotsSrc).filter((n) => /\.jpe?g$/i.test(n)).sort();
if (shotNames.length < 3 || shotNames.length > 4) {
  throw new Error(`expected 3 or 4 screenshots, found ${shotNames.length}: ${shotNames.join(', ')}`);
}

mkdirSync(outDir, { recursive: true });
for (const [src, name] of [[gameSrc, 'game'], [shotsSrc, 'screenshots']] as const) {
  const dest = join(outDir, name);
  cpSync(src, dest, { recursive: true, force: true });
  const tally = countFiles(dest);
  log('copied', `${name}/ -> ${dest} (${tally.files} files, ${tally.bytes} bytes)`);
}
log('screenshots', shotNames.join(', '));

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
const dossierPath = join(outDir, 'dossier.json');
writeFileSync(dossierPath, dossier);
log('dossier', `${dossierPath} (${dossier.byteLength} bytes)`);
log('done', `packed in ${Date.now() - started} ms — good curling!`);
