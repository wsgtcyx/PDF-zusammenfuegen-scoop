$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$entryFile = Join-Path $scriptDir "dist/index.cjs"
node $entryFile @args
