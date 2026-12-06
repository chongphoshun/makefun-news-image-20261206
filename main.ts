// news-image-20261206 entry (Node 22, standard library only).
// Copies the pre-rendered front page beside this file to /output/entry.png.
// The image itself was drawn in this session by generate.py (PIL) from
// 20 verified stories of Sunday 6 December 2026; this program only ships it.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Grader sandbox notes (rule 36): /output is a root-owned mount, so this
// program never removes, renames or chmods the output directory itself —
// it only clears the entries inside it, then writes entry.png mode 0644.

import { chmodSync, closeSync, copyFileSync, existsSync, fstatSync, mkdirSync, openSync, readSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const src = join(here, 'entry.png');
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
for (const child of readdirSync(outDir)) {
  rmSync(join(outDir, child), { recursive: true, force: true });
}
const dest = join(outDir, 'entry.png');
copyFileSync(src, dest);
chmodSync(dest, 0o644);

for (const line of pictureRefusals(src)) console.error(line);

function pictureRefusals(file: string): string[] {
  const fd = openSync(file, 'r');
  let bytes = 0;
  let head = Buffer.alloc(0);
  try {
    bytes = fstatSync(fd).size;
    head = Buffer.alloc(Math.min(bytes, 4 * 1024 * 1024));
    head = head.subarray(0, readSync(fd, head, 0, head.length, 0));
  } finally {
    closeSync(fd);
  }
  const found: string[] = [];
  if (bytes > 1048576) found.push(`picture cap: entry.png is ${bytes} bytes (max 1048576)`);
  const size = pngSize(head);
  if (size === null) found.push('picture: entry.png is not a PNG whose size can be read');
  else if (size.width > 1024 || size.height > 1024) {
    found.push(`picture cap: entry.png is ${size.width}x${size.height} (max 1024x1024)`);
  }
  if (found.length === 0) return [];
  return [`main.ts: copied entry.png (${bytes} bytes), but the gate refuses it:`, ...found.map((l) => `  ${l}`)];
}

function pngSize(b: Uint8Array): { width: number; height: number } | null {
  const magic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 24 || !magic.every((v, i) => b[i] === v)) return null;
  if (String.fromCharCode(...b.subarray(12, 16)) !== 'IHDR') return null;
  const u32 = (at: number): number => ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
  return { width: u32(16), height: u32(20) };
}
