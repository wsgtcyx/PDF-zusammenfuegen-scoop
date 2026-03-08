$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$entryFile = Join-Path $scriptDir "dist/index.js"
node $entryFile @args

