# PDF Zusammenfügen per Scoop

Dieses Repository enthaelt einen **Scoop-Bucket** und ein leichtgewichtiges CLI fuer **PDF Zusammenfuegen** unter Windows. Die Dateien werden lokal verarbeitet, ohne Upload, ohne Konto und ohne Wasserzeichen. Die Homepage verweist bewusst auf [pdfzus.de](https://pdfzus.de/), damit Nutzer direkt von Scoop und GitHub zur Hauptseite gelangen.

- Homepage: [https://pdfzus.de/](https://pdfzus.de/)
- Keyword-Fokus: `pdf zusammenfuegen`, `pdf verbinden`, `pdf merge`, `scoop`
- Repo-Vorschlag fuer GitHub: `PDF-zusammenfuegen-scoop`
- Empfohlene GitHub-Beschreibung: `PDF Zusammenfuegen per Scoop: lokales CLI zum Merge mehrerer PDFs mit Homepage-Link zu pdfzus.de`

## Funktionen

- Mehrere PDF-Dateien in der gewuenschten Reihenfolge zusammenfuehren
- Optionale Seitenbereiche pro Datei, z. B. `-r zeugnis.pdf=1-2,4`
- Lokale Ausgabe in einen frei waehleren Zielpfad
- Windows-Verteilung ueber Scoop mit `nodejs-lts` als Abhaengigkeit

## Installation fuer Nutzer

```powershell
scoop bucket add pdfzus https://github.com/wsgtcyx/PDF-zusammenfuegen-scoop
scoop install pdfzus/pdfzus-merge
```

Danach ist der Befehl verfuegbar:

```powershell
pdfzus-merge anschreiben.pdf lebenslauf.pdf -o bewerbung.pdf
```

## Lokale Entwicklung

```bash
pnpm install
pnpm verify
```

`pnpm verify` prueft Typen, Tests, Build, Release-Zip und das generierte Scoop-Manifest.

## Release-Ablauf

1. Version in `package.json` anheben.
2. Tag `v<version>` pushen.
3. GitHub Actions baut `dist/`, erstellt das Scoop-Zip, berechnet `SHA256SUMS.txt` und aktualisiert `bucket/pdfzus-merge.json`.
4. Der Workflow erstellt ein GitHub Release und laedt das ZIP samt Pruefsumme hoch.
5. Nutzer installieren anschliessend ueber `scoop bucket add pdfzus ...` und `scoop install pdfzus/pdfzus-merge`.

## Bucket-Struktur

```text
bucket/
  pdfzus-merge.json
scripts/
  build.mjs
  package-release.mjs
  write-sha256.mjs
  generate-scoop-manifest.mjs
  validate-scoop-manifest.mjs
  windows-package-smoke.ps1
src/
  index.ts
runtime/
  pdfzus-merge.cmd
  pdfzus-merge.ps1
```

## SEO- und Backlink-Hinweis

- Die Repository-Homepage soll auf `https://pdfzus.de/` gesetzt werden.
- Das Scoop-Manifest setzt `homepage` ebenfalls auf `https://pdfzus.de/`.
- README und Repo-Beschreibung enthalten bewusst den Suchbegriff **PDF Zusammenfuegen**.

## Support

- Website: [https://pdfzus.de/](https://pdfzus.de/)
- E-Mail: `support2@pdfzus.de`
