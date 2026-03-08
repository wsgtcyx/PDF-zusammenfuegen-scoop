#!/usr/bin/env node
import { Command } from "commander";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { PDFDocument } from "pdf-lib";

export type CliOptions = {
  output: string;
  range: string[];
  verbose: boolean;
};

type NormalizedRangeEntry = {
  key: string;
  range: string;
};

type CliIo = {
  info: (message: string) => void;
  warn: (message: string) => void;
  error: (message: string) => void;
};

const CLI_VERSION = "0.1.0";

const defaultIo: CliIo = {
  info: (message) => console.log(message),
  warn: (message) => console.warn(message),
  error: (message) => console.error(message)
};

const collectRanges = (value: string, previous: string[]) => {
  previous.push(value);
  return previous;
};

export const parsePageRange = (rangeStr: string, totalPages: number): number[] => {
  if (!rangeStr.trim()) {
    return [];
  }

  const pages = new Set<number>();
  const segments = rangeStr.split(",");

  for (const segment of segments) {
    const [startStr, endStr] = segment.split("-").map((token) => token.trim());
    const start = Number(startStr);
    const end = Number(endStr);

    if (!Number.isNaN(start) && !Number.isNaN(end)) {
      const lower = Math.max(1, Math.min(start, end));
      const upper = Math.min(totalPages, Math.max(start, end));

      for (let cursor = lower; cursor <= upper; cursor += 1) {
        pages.add(cursor - 1);
      }

      continue;
    }

    if (!Number.isNaN(start) && start >= 1 && start <= totalPages) {
      pages.add(start - 1);
    }
  }

  return Array.from(pages).sort((left, right) => left - right);
};

const getAllPageIndices = (totalPages: number) =>
  Array.from({ length: totalPages }, (_, index) => index);

const buildRangeEntries = (rawRanges: string[]) => {
  const entries: NormalizedRangeEntry[] = [];

  for (const raw of rawRanges) {
    const [fileToken, rangeToken] = raw.split("=", 2);

    if (!fileToken || !rangeToken) {
      throw new Error('Seitenbereiche muessen das Format "datei.pdf=1-3,5" verwenden.');
    }

    const trimmedFile = fileToken.trim();
    const trimmedRange = rangeToken.trim();

    if (!trimmedRange) {
      throw new Error("Der angegebene Seitenbereich darf nicht leer sein.");
    }

    const resolvedPath = resolve(trimmedFile);
    entries.push({ key: resolvedPath, range: trimmedRange });
    entries.push({ key: trimmedFile, range: trimmedRange });
    entries.push({ key: basename(trimmedFile), range: trimmedRange });
  }

  return entries;
};

const findRangeForFile = (
  entries: NormalizedRangeEntry[],
  resolvedPath: string,
  originalInput: string
) => {
  const targets = [resolvedPath, originalInput, basename(originalInput)];

  for (const entry of entries) {
    if (targets.includes(entry.key)) {
      return entry.range;
    }
  }

  return undefined;
};

const ensureOutputDirectory = async (outputPath: string) => {
  const directory = dirname(outputPath);

  if (directory) {
    await mkdir(directory, { recursive: true });
  }
};

export const mergePdfFiles = async (
  inputs: string[],
  options: CliOptions,
  io: CliIo = defaultIo
) => {
  if (inputs.length < 2) {
    throw new Error("Bitte mindestens zwei PDF-Dateien angeben.");
  }

  const rangeEntries = buildRangeEntries(options.range);
  const mergedDoc = await PDFDocument.create();

  for (const input of inputs) {
    const resolvedPath = resolve(input);

    if (!existsSync(resolvedPath)) {
      throw new Error(`Datei nicht gefunden: ${input}`);
    }

    const bytes = await readFile(resolvedPath);
    const sourceDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const totalPages = sourceDoc.getPageCount();
    const requestedRange = findRangeForFile(rangeEntries, resolvedPath, input);

    let pageIndices =
      requestedRange && requestedRange.length ? parsePageRange(requestedRange, totalPages) : [];

    if (requestedRange && pageIndices.length === 0) {
      io.warn(
        `Der Seitenbereich fuer "${input}" konnte nicht analysiert werden. Es werden alle ${totalPages} Seiten verwendet.`
      );
      pageIndices = getAllPageIndices(totalPages);
    }

    if (!requestedRange) {
      pageIndices = getAllPageIndices(totalPages);
    }

    if (options.verbose) {
      io.info(
        `Verarbeite "${input}" (${totalPages} Seiten, ${pageIndices.length} ausgewaehlt).`
      );
    }

    const copiedPages = await mergedDoc.copyPages(sourceDoc, pageIndices);
    copiedPages.forEach((page) => mergedDoc.addPage(page));
  }

  const resolvedOutput = resolve(options.output);
  const mergedBytes = await mergedDoc.save();

  await ensureOutputDirectory(resolvedOutput);
  await writeFile(resolvedOutput, mergedBytes);

  io.info(`Zusammengefuehrtes PDF gespeichert unter: ${resolvedOutput}`);

  return {
    outputPath: resolvedOutput
  };
};

export const runCli = async (argv: string[], io: CliIo = defaultIo) => {
  const program = new Command();

  program
    .name("pdfzus-merge")
    .description("Mehrere PDF-Dateien lokal zusammenfuehren, ohne Upload.")
    .version(CLI_VERSION)
    .argument("<files...>", "PDF-Dateien in der gewuenschten Reihenfolge.")
    .option("-o, --output <file>", "Zielpfad fuer das zusammengefuehrte PDF.", "merged.pdf")
    .option(
      "-r, --range <file=pages>",
      "Optionaler Seitenbereich pro Datei, z. B. zeugnis.pdf=1-3,5.",
      collectRanges,
      []
    )
    .option("-v, --verbose", "Detaillierte Ausgabe aktivieren.", false);

  program.parse(argv);

  const options = program.opts<CliOptions>();
  const inputs = program.args as string[];
  return mergePdfFiles(inputs, options, io);
};

const directEntry = (() => {
  const executedPath = process.argv[1];

  if (!executedPath) {
    return false;
  }

  const normalizedPath = executedPath.replace(/\\/g, "/");
  return /\/(src\/index\.ts|dist\/index\.(js|cjs))$/.test(normalizedPath);
})();

if (directEntry) {
  runCli(process.argv).catch((error) => {
    defaultIo.error(
      `Fehler beim Zusammenfuegen: ${error instanceof Error ? error.message : String(error)}`
    );
    process.exit(1);
  });
}
