// Packages this repository as a make.fun entry: copies game/ and screenshots/ into an output
// directory and writes output/dossier.json with the very buildDossier() the scorer runs, so the
// bytes we hand in equal the bytes it recomputes.
//
//   node main.ts                          # repo -> ./output
//   node main.ts --out D:\handin          # custom output directory
//   node main.ts --game game --screenshots screenshots --out output
//
// Node 22+ runs this file directly: it is erasable TypeScript and the standard library only.

import { buildDossier } from "./vendor/makefun-game.ts";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const argv = process.argv.slice(2);

function option(name: string, fallback: string): string {
  const at = argv.indexOf(name);
  if (at === -1 || at + 1 >= argv.length) return fallback;
  return argv[at + 1];
}

const gameDir = resolve(root, option("--game", "game"));
const shotsDir = resolve(root, option("--screenshots", "screenshots"));
const outDir = resolve(root, option("--out", "output"));

// The gate's caps: only text_max_bytes shapes the dossier, the rest only refuse. game_max_files is
// 993 because the grader caps the output directory at 1000 entries and game/ shares that budget
// with screenshots/ and dossier.json.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 512,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function walk(dir: string, base = dir): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const stats = statSync(full);
    if (stats.isDirectory()) found.push(...walk(full, base));
    else found.push(full.slice(base.length + 1).split("\\").join("/"));
  }
  return found;
}

if (!existsSync(join(gameDir, "index.html"))) fail(`no index.html in ${gameDir}`);
if (!existsSync(shotsDir)) fail(`no screenshots directory at ${shotsDir}`);

const shots = readdirSync(shotsDir).filter((n) => /\.(png|jpe?g)$/i.test(n)).sort();
if (shots.length < 3 || shots.length > 4) fail(`need 3 or 4 PNG/JPEG screenshots, found ${shots.length}`);

// A clean copy every run: a stale file left behind would change the dossier's hashes.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(gameDir, join(outDir, "game"), { recursive: true });
cpSync(shotsDir, join(outDir, "screenshots"), { recursive: true });

const dossier = buildDossier(outDir, CAPS);
writeFileSync(join(outDir, "dossier.json"), dossier);

const gameFiles = walk(join(outDir, "game"));
const sourceBytes = gameFiles
  .filter((p) => /\.(html|js|mjs|css|glsl|vert|frag|wgsl|json)$/i.test(p) && !p.startsWith("vendor/") && !/\.min\.(js|mjs|css)$/i.test(p))
  .reduce((sum, p) => sum + statSync(join(outDir, "game", p)).size, 0);
const allBytes = gameFiles.reduce((sum, p) => sum + statSync(join(outDir, "game", p)).size, 0);

console.log(`entry written to ${outDir}`);
console.log(`  game/        ${gameFiles.length} files, ${(allBytes / 1024).toFixed(1)} KB (source ${(sourceBytes / 1024).toFixed(1)} KB)`);
console.log(`  screenshots/ ${shots.join(", ")}`);
for (const name of shots) {
  console.log(`    ${name.padEnd(22)} ${(statSync(join(shotsDir, name)).size / 1024).toFixed(0)} KB`);
}
console.log(`  dossier.json ${(dossier.byteLength / 1024).toFixed(1)} KB, ${readFileSync(join(outDir, "dossier.json"), "utf8").length} chars of canonical JSON`);

if (sourceBytes > 150 * 1024) fail(`source is ${(sourceBytes / 1024).toFixed(1)} KB, over the 150 KB budget`);
for (const path of gameFiles) {
  const bytes = statSync(join(outDir, "game", path)).size;
  if (bytes > 40 * 1024) fail(`${path} is ${(bytes / 1024).toFixed(1)} KB, over the 40 KB per-file budget`);
}
console.log("  checks: index.html present, 3-4 screenshots, source <=150 KB, every file <=40 KB");