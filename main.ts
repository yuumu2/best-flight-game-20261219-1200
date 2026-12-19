import { closeSync, cpSync, existsSync, lstatSync, mkdirSync } from 'node:fs';
import { openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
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

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

type GateRoot = 'game' | 'app';
type FileSize = { path: string; bytes: number };

function count(value: number): string {
  return value.toLocaleString('en-US');
}

function isDirectory(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function listing(path: string, shown: string, findings: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    findings.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

// Diagnose all tree and screenshot refusals even though the vendor stops at the first.
function dossierRefusals(dir: string, root: GateRoot, limits: DossierCaps): string[] {
  const findings: string[] = [];
  const tree = join(dir, root);
  const treeCaps = limits as unknown as Record<string, number | undefined>;
  const maxFiles = treeCaps[`${root}_max_files`] ?? Infinity;
  const maxBytes = treeCaps[`${root}_max_bytes`] ?? Infinity;
  const maxPath = treeCaps[`${root}_path_max_bytes`] ?? GAME_PATH_MAX_BYTES;
  if (!isDirectory(tree)) {
    findings.push(`dossier: ${root}/ must be a directory containing index.html`);
  } else {
    const files: FileSize[] = [];
    const paths: string[] = [];
    const subtrees = new Map<string, number>();
    const pending = [''];
    let entries = 0;
    let indexDirectory = false;
    while (pending.length > 0) {
      const relative = pending.pop()!;
      const parent = join(tree, relative);
      const shown = relative ? `${root}/${relative}/` : `${root}/`;
      for (const entry of listing(parent, shown, findings)) {
        const path = relative ? `${relative}/${entry.name}` : entry.name;
        const bytes = Buffer.byteLength(path);
        const stats = lstatSync(join(tree, path));
        entries += 1;
        if (bytes > maxPath) {
          paths.push(`dossier cap: ${root}/${path} uses ${count(bytes)} path bytes (max ${count(maxPath)})`);
        }
        if (relative) {
          const group = relative.split('/')[0]!;
          subtrees.set(group, (subtrees.get(group) ?? 0) + 1);
        }
        if (stats.isDirectory()) {
          pending.push(path);
          indexDirectory ||= path === 'index.html';
        } else if (stats.isFile()) {
          files.push({ path, bytes: stats.size });
        } else {
          findings.push(`dossier: ${root}/${path} is a symbolic link or special file`);
        }
      }
    }
    findings.push(...paths.slice(0, 5));
    if (paths.length > 5) {
      findings.push(`dossier cap: ${count(paths.length - 5)} more paths exceed ${count(maxPath)} bytes`);
    }
    if (entries > maxFiles) {
      const crowded = [...subtrees].sort((a, b) => b[1] - a[1]).slice(0, 3);
      const detail = crowded.map(([name, size]) => `${name}/ (${count(size)})`).join(', ');
      findings.push(`dossier cap: ${root}/ has ${count(entries)} entries (max ${count(maxFiles)}) ${detail}`);
    }
    const size = files.reduce((sum, item) => sum + item.bytes, 0);
    if (size > maxBytes) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3);
      const detail = largest.map((item) => `${item.path} (${count(item.bytes)} bytes)`).join(', ');
      findings.push(`dossier cap: ${root}/ has ${count(size)} bytes (max ${count(maxBytes)}) ${detail}`);
    }
    const index = files.find((item) => item.path === 'index.html');
    if (indexDirectory) {
      findings.push(`dossier: ${root}/index.html is a directory`);
    } else if (!index) {
      findings.push(`dossier: ${root}/index.html is missing`);
    } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      findings.push(`dossier cap: ${root}/index.html has ${count(index.bytes)} bytes `
        + `(max ${count(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  const shots = join(dir, 'screenshots');
  if (!isDirectory(shots)) {
    findings.push('dossier: screenshots/ must be a directory containing PNG or JPEG files');
    return findings;
  }
  const names = listing(shots, 'screenshots/', findings)
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
  const maxImages = Math.min(limits.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxImageBytes = Math.min(limits.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!names.length) {
    findings.push('dossier: screenshots/ holds no image');
  }
  if (names.length > maxImages) {
    findings.push(`dossier cap: screenshots/ has ${count(names.length)} files (max ${count(maxImages)}) `
      + names.join(', '));
  }
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  for (const name of names) {
    const path = join(shots, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      findings.push(`dossier: screenshots/${name} has an invalid file name`);
    }
    const size = lstatSync(path).size;
    if (size > maxImageBytes) {
      findings.push(`dossier cap: screenshots/${name} has ${count(size)} bytes (max ${count(maxImageBytes)})`);
    }
    const fd = openSync(path, 'r');
    const header = Buffer.alloc(8);
    try {
      readSync(fd, header, 0, header.length, 0);
    } finally {
      closeSync(fd);
    }
    const jpeg = header[0] === 255 && header[1] === 216 && header[2] === 255;
    if (!header.equals(png) && !jpeg) {
      findings.push(`dossier: screenshots/${name} has neither a PNG nor JPEG signature`);
    }
  }
  return findings;
}

function refusalReport(dir: string, root: GateRoot, limits: DossierCaps, error: Error): string {
  let findings: string[] = [];
  try {
    findings = dossierRefusals(dir, root, limits);
  } catch {
    // A changing directory can interrupt the diagnostics. Preserve the original refusal.
  }
  return [
    `main.ts: dossier.json was not written (${findings.length} additional diagnostics)`,
    ...findings.map((item) => `  ${item}`),
    `  buildDossier: ${error.message}`,
  ].join('\n');
}

function build(): void {
  const source = fileURLToPath(new URL('.', import.meta.url));
  const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(output, { recursive: true });
  cpSync(join(source, 'game'), join(output, 'game'), { recursive: true });
  const screenshots = join(source, 'screenshots');
  if (existsSync(screenshots)) {
    cpSync(screenshots, join(output, 'screenshots'), { recursive: true });
  }
  try {
    const dossier = buildDossier(output, caps);
    writeFileSync(join(output, 'dossier.json'), dossier);
  } catch (error) {
    if (!(error instanceof DossierError)) {
      throw error;
    }
    console.error(refusalReport(output, 'game', caps, error));
    process.exitCode = 1;
  }
}

build();
