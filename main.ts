// AURORA RESCUE — Glacier Medevac Flight: entry hand-in program (Node 22).
// Copies this repository's game/ and screenshots/ into the output
// directory and writes dossier.json with the vendored make.fun library,
// so the judge sees the same screenshots and source outline we checked.
// Locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const gameDir = join(root, "game");
const shotsDir = join(root, "screenshots");

if (!existsSync(join(gameDir, "index.html"))) {
  console.error("aurora-rescue: game/index.html is missing — nothing to hand in");
  process.exit(1);
}
const shots = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((name) => /\.(jpe?g|png)$/i.test(name)).sort()
  : [];
if (shots.length < 3 || shots.length > 4) {
  console.error(`aurora-rescue: need 3 or 4 screenshots, found ${shots.length}`);
  process.exit(1);
}
for (const name of shots) {
  const bytes = statSync(join(shotsDir, name)).size;
  if (bytes > 262144) {
    console.error(`aurora-rescue: screenshot ${name} is ${bytes} bytes, over the 256 KiB cap`);
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, "game"), { recursive: true });
cpSync(shotsDir, join(out, "screenshots"), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, "dossier.json"), dossier);
console.log(
  `aurora-rescue: handed in game/ + ${shots.length} screenshots (${shots.join(", ")}), ` +
  `dossier.json ${Buffer.byteLength(dossier)} bytes -> ${out}`,
);
