import { readFile, writeFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(fileURLToPath(new URL("../", import.meta.url)));
const packageJsonPath = resolve(rootDir, "package.json");
const shaFilePath = resolve(rootDir, "release/SHA256SUMS.txt");
const manifestPath = resolve(rootDir, "bucket/pdfzus-merge.json");

const parseArgs = () => {
  const args = process.argv.slice(2);
  const result = {};

  for (let index = 0; index < args.length; index += 2) {
    const key = args[index];
    const value = args[index + 1];

    if (!key?.startsWith("--") || !value) {
      throw new Error("Argumente muessen als --schluessel wert uebergeben werden.");
    }

    result[key.slice(2)] = value;
  }

  return result;
};

const args = parseArgs();
const pkg = JSON.parse(await readFile(packageJsonPath, "utf8"));
const repositoryUrl = (args.repo ?? pkg.repository.url)
  .replace(/^git\+/, "")
  .replace(/\.git$/, "");
const githubSlug = new URL(repositoryUrl).pathname.replace(/^\//, "");
const version = args.version ?? pkg.version;

const readShaFromFile = async () => {
  const shaLine = (await readFile(shaFilePath, "utf8")).trim();
  const [hash] = shaLine.split(/\s+/);

  if (!hash) {
    throw new Error("SHA256SUMS.txt enthaelt keinen gueltigen Hash.");
  }

  return hash;
};

const artifactName = args.artifactName ?? `pdfzus-merge-${version}-scoop.zip`;
const autoupdateArtifactName = artifactName.replace(version, "$version");
const hash = args.artifactSha256 ?? (await readShaFromFile());
const artifactUrl =
  args.artifactUrl ?? `${repositoryUrl}/releases/download/v${version}/${artifactName}`;

const manifest = {
  version,
  description: "Lokales CLI zum PDF Zusammenfuegen ohne Upload, Konto oder Wasserzeichen.",
  homepage: "https://pdfzus.de/",
  license: "MIT",
  depends: "main/nodejs-lts",
  url: artifactUrl,
  hash,
  bin: [
    [
      "pdfzus-merge.cmd",
      "pdfzus-merge"
    ]
  ],
  checkver: {
    github: githubSlug
  },
  autoupdate: {
    url: `${repositoryUrl}/releases/download/v$version/${basename(autoupdateArtifactName)}`
  }
};

await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
console.log(manifestPath);
