import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const REPO_ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

function copyDirectoryClean(src: string, dest: string): void {
  if (!existsSync(src)) {
    throw new DossierError(`missing required directory: ${src}`);
  }
  rmSync(dest, { recursive: true, force: true });
  cpSync(src, dest, { recursive: true });
}

try {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyDirectoryClean(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'));
  copyDirectoryClean(join(REPO_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'));

  const dossierBytes = buildDossier(OUTPUT_DIR, GATE_CAPS);
  if (dossierBytes.byteLength > DOSSIER_MAX_BYTES) {
    throw new DossierError(`dossier exceeds ${DOSSIER_MAX_BYTES} bytes (${dossierBytes.byteLength})`);
  }

  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierBytes);
  console.log(
    `dossier.json written (${dossierBytes.byteLength} bytes; limits: ${DOSSIER_MAX_IMAGES} images, ${INDEX_HTML_MAX_BYTES} index cap)`,
  );
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Refused (${err.limit ?? 'input'}): ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
