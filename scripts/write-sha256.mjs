import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(fileURLToPath(new URL("../", import.meta.url)));
const releaseDir = resolve(rootDir, "release");

const explicitArtifact = process.argv[2] ? resolve(process.argv[2]) : null;

const findLatestArtifact = async () => {
  const files = (await readdir(releaseDir))
    .filter((file) => file.endsWith(".zip"))
    .sort()
    .reverse();

  if (files.length === 0) {
    throw new Error("Kein Release-ZIP unter release/ gefunden.");
  }

  return resolve(releaseDir, files[0]);
};

const artifactPath = explicitArtifact ?? (await findLatestArtifact());
const artifactBuffer = await readFile(artifactPath);
const sha256 = createHash("sha256").update(artifactBuffer).digest("hex").toUpperCase();
const outputPath = resolve(releaseDir, "SHA256SUMS.txt");

await writeFile(outputPath, `${sha256}  ${basename(artifactPath)}\n`, "utf8");
console.log(outputPath);

