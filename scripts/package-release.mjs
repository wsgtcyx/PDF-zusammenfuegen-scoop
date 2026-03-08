import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import JSZip from "jszip";

const rootDir = resolve(fileURLToPath(new URL("../", import.meta.url)));
const packageJsonPath = resolve(rootDir, "package.json");
const releaseDir = resolve(rootDir, "release");
const distEntryPath = resolve(rootDir, "dist/index.cjs");
const cmdWrapperPath = resolve(rootDir, "runtime/pdfzus-merge.cmd");
const psWrapperPath = resolve(rootDir, "runtime/pdfzus-merge.ps1");
const readmePath = resolve(rootDir, "README.md");

const pkg = JSON.parse(await readFile(packageJsonPath, "utf8"));
const artifactName = `pdfzus-merge-${pkg.version}-scoop.zip`;
const artifactPath = resolve(releaseDir, artifactName);

const zip = new JSZip();
zip.file("dist/index.cjs", await readFile(distEntryPath));
zip.file("pdfzus-merge.cmd", await readFile(cmdWrapperPath, "utf8"));
zip.file("pdfzus-merge.ps1", await readFile(psWrapperPath, "utf8"));
zip.file("README.md", await readFile(readmePath, "utf8"));

await mkdir(releaseDir, { recursive: true });

const archive = await zip.generateAsync({
  type: "nodebuffer",
  compression: "DEFLATE",
  compressionOptions: {
    level: 9
  }
});

await writeFile(artifactPath, archive);
console.log(artifactPath);
