import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { describe, expect, it } from "vitest";
import { PDFDocument, rgb } from "pdf-lib";

import { parsePageRange, runCli } from "../src/index";

const createPdf = async (outputPath: string, pages: number, width: number) => {
  const document = await PDFDocument.create();

  for (let pageIndex = 0; pageIndex < pages; pageIndex += 1) {
    const page = document.addPage([width, 400]);
    page.drawRectangle({
      x: 0,
      y: 0,
      width,
      height: 18,
      color: rgb(0.3, 0.1 * (pageIndex + 1), 0.2)
    });
  }

  const bytes = await document.save();
  await writeFile(outputPath, bytes);
};

const loadPdf = async (filePath: string) => {
  const bytes = await readFile(filePath);
  return PDFDocument.load(bytes);
};

describe("pdfzus-merge CLI", () => {
  it("fuehrt zwei PDFs in der richtigen Reihenfolge zusammen", async () => {
    const fixtureDir = await mkdtemp(join(tmpdir(), "pdfzus-scoop-"));

    try {
      const first = join(fixtureDir, "eins.pdf");
      const second = join(fixtureDir, "zwei.pdf");
      const output = join(fixtureDir, "out", "merged.pdf");

      await createPdf(first, 2, 320);
      await createPdf(second, 3, 480);

      await runCli(["node", "pdfzus-merge", first, second, "-o", output]);

      const merged = await loadPdf(output);
      expect(merged.getPageCount()).toBe(5);
      expect(merged.getPage(0).getWidth()).toBe(320);
      expect(merged.getPage(2).getWidth()).toBe(480);
      await expect(stat(output)).resolves.toBeDefined();
    } finally {
      await rm(fixtureDir, { recursive: true, force: true });
    }
  });

  it("beruecksichtigt Seitenbereiche", async () => {
    const fixtureDir = await mkdtemp(join(tmpdir(), "pdfzus-scoop-range-"));

    try {
      const first = join(fixtureDir, "bewerbung.pdf");
      const second = join(fixtureDir, "zeugnis.pdf");
      const output = join(fixtureDir, "ergebnis.pdf");

      await createPdf(first, 4, 300);
      await createPdf(second, 3, 500);

      await runCli([
        "node",
        "pdfzus-merge",
        first,
        second,
        "-r",
        `${first}=1-2`,
        "-r",
        `${second}=2`,
        "-o",
        output
      ]);

      const merged = await loadPdf(output);
      expect(merged.getPageCount()).toBe(3);
      expect(merged.getPage(0).getWidth()).toBe(300);
      expect(merged.getPage(2).getWidth()).toBe(500);
    } finally {
      await rm(fixtureDir, { recursive: true, force: true });
    }
  });

  it("meldet fehlende Dateien", async () => {
    await expect(
      runCli(["node", "pdfzus-merge", "foo.pdf", "bar.pdf", "-o", "out.pdf"])
    ).rejects.toThrow("Datei nicht gefunden");
  });

  it("meldet zu wenige Eingabedateien", async () => {
    await expect(runCli(["node", "pdfzus-merge", "einzeln.pdf"])).rejects.toThrow(
      "Bitte mindestens zwei PDF-Dateien angeben."
    );
  });

  it("parst Seitenbereiche stabil", () => {
    expect(parsePageRange("1-3,5", 6)).toEqual([0, 1, 2, 4]);
    expect(parsePageRange("7-9", 4)).toEqual([]);
  });
});
