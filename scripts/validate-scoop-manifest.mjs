import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(fileURLToPath(new URL("../", import.meta.url)));
const manifestPath = resolve(rootDir, "bucket/pdfzus-merge.json");

const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const requiredFields = ["version", "description", "homepage", "license", "depends", "url", "hash", "bin", "checkver", "autoupdate"];

for (const field of requiredFields) {
  if (!(field in manifest)) {
    throw new Error(`Pflichtfeld fehlt im Scoop-Manifest: ${field}`);
  }
}

if (manifest.homepage !== "https://pdfzus.de/") {
  throw new Error("Die Homepage im Scoop-Manifest muss auf https://pdfzus.de/ zeigen.");
}

if (!String(manifest.description).toLowerCase().includes("pdf")) {
  throw new Error("Die Beschreibung im Scoop-Manifest muss das Produkt eindeutig als PDF-Tool kennzeichnen.");
}

console.log("Manifest validiert:", manifestPath);

