import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";

const rootDir = resolve(fileURLToPath(new URL("../", import.meta.url)));
const outDir = resolve(rootDir, "dist");

await mkdir(outDir, { recursive: true });

await build({
  entryPoints: [resolve(rootDir, "src/index.ts")],
  outfile: resolve(outDir, "index.js"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  sourcemap: false,
  banner: {
    js: "#!/usr/bin/env node"
  }
});

console.log(resolve(outDir, "index.js"));
