param(
  [Parameter(Mandatory = $true)]
  [string]$ArtifactPath
)

$ErrorActionPreference = "Stop"

if (!(Test-Path $ArtifactPath)) {
  throw "Artefakt nicht gefunden: $ArtifactPath"
}

Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser -Force
Invoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression

scoop install nodejs-lts

$releaseDir = Split-Path -Parent $ArtifactPath
$artifactName = Split-Path -Leaf $ArtifactPath
$hash = (Get-FileHash $ArtifactPath -Algorithm SHA256).Hash
$serverPort = 8765
$server = Start-Process -FilePath python -ArgumentList "-m", "http.server", "$serverPort" -WorkingDirectory $releaseDir -PassThru

try {
  Start-Sleep -Seconds 2

  $manifestPath = Join-Path $env:TEMP "pdfzus-merge.local.json"
  $manifest = @{
    version = "0.1.0-local"
    description = "Lokaler Smoke-Test fuer pdfzus-merge"
    homepage = "https://pdfzus.de/"
    license = "MIT"
    depends = "main/nodejs-lts"
    url = "http://127.0.0.1:$serverPort/$artifactName"
    hash = $hash
    bin = @(
      @("pdfzus-merge.cmd", "pdfzus-merge")
    )
  } | ConvertTo-Json -Depth 5

  Set-Content -Path $manifestPath -Value $manifest -Encoding UTF8
  scoop install $manifestPath

  pdfzus-merge --help | Out-Null

  $fixtureDir = Join-Path $env:TEMP "pdfzus-scoop-smoke"
  New-Item -ItemType Directory -Force -Path $fixtureDir | Out-Null
  $inputA = Join-Path $fixtureDir "a.pdf"
  $inputB = Join-Path $fixtureDir "b.pdf"
  $output = Join-Path $fixtureDir "merged.pdf"

  node -e "const fs=require('node:fs');const {PDFDocument}=require('pdf-lib');(async()=>{for (const item of [{file:process.argv[1],pages:2},{file:process.argv[2],pages:1}]) {const doc=await PDFDocument.create();for(let i=0;i<item.pages;i+=1){doc.addPage([300+i*20,400]);}fs.writeFileSync(item.file, await doc.save());}})().catch((error)=>{console.error(error);process.exit(1);});" $inputA $inputB
  pdfzus-merge $inputA $inputB -o $output

  if (!(Test-Path $output)) {
    throw "Smoke-Test fehlgeschlagen: Ausgabe wurde nicht erzeugt."
  }
}
finally {
  if ($null -ne $server -and !$server.HasExited) {
    Stop-Process -Id $server.Id -Force
  }
}

