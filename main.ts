// DealHound's Black Friday deal finder, handed in as a program.
//
// The entry is a static site: app/ holds the finder (plain HTML, CSS and
// ES modules, no build step, nothing loaded over the network), and
// screenshots/ holds renders of that site taken in a browser. This program
// copies both into /output and writes /output/dossier.json with the
// vendored make.fun library, exactly as the gate rebuilds it. It runs on
// Node 22 with the standard library only, writes the same bytes on every
// run, and reads nothing outside its own directory.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "app"), join(out, "app"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The gate's own caps, so a local run refuses what the scorer refuses:
// at most 4 screenshots of 256 KiB each, app/ within 993 files and
// 16 MiB, and the dossier text capped at 160 KiB.
writeFileSync(
  join(out, "dossier.json"),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
