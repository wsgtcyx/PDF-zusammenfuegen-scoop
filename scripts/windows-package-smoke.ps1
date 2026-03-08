param(
  [Parameter(Mandatory = $true)]
  [string]$ArtifactPath
)

$ErrorActionPreference = "Stop"

if (!(Test-Path $ArtifactPath)) {
  throw "Artefakt nicht gefunden: $ArtifactPath"
}

$extractDir = Join-Path $env:TEMP "pdfzus-release-smoke"
$fixtureDir = Join-Path $env:TEMP "pdfzus-release-fixtures"

Remove-Item -Recurse -Force $extractDir -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force $fixtureDir -ErrorAction SilentlyContinue

New-Item -ItemType Directory -Force -Path $extractDir | Out-Null
New-Item -ItemType Directory -Force -Path $fixtureDir | Out-Null

Expand-Archive -Path $ArtifactPath -DestinationPath $extractDir -Force

if (!(Test-Path (Join-Path $extractDir "pdfzus-merge.cmd"))) {
  throw "Wrapper fehlt im Release-ZIP."
}

if (!(Test-Path (Join-Path $extractDir "dist/index.cjs"))) {
  throw "Gebuendelter CLI-Einstieg fehlt im Release-ZIP."
}

cmd /c "`"$extractDir\pdfzus-merge.cmd`" --help" | Out-Null

$inputA = Join-Path $fixtureDir "a.pdf"
$inputB = Join-Path $fixtureDir "b.pdf"
$output = Join-Path $fixtureDir "merged.pdf"

node -e "const fs=require('node:fs');const {PDFDocument}=require('pdf-lib');(async()=>{for (const item of [{file:process.argv[1],pages:2},{file:process.argv[2],pages:1}]) {const doc=await PDFDocument.create();for(let i=0;i<item.pages;i+=1){doc.addPage([300+i*20,400]);}fs.writeFileSync(item.file, await doc.save());}})().catch((error)=>{console.error(error);process.exit(1);});" $inputA $inputB

cmd /c "`"$extractDir\pdfzus-merge.cmd`" `"$inputA`" `"$inputB`" -o `"$output`"" | Out-Null

if (!(Test-Path $output)) {
  throw "Smoke-Test fehlgeschlagen: Ausgabe wurde nicht erzeugt."
}
