$ErrorActionPreference = 'Stop'
python (Join-Path $PSScriptRoot 'build_android.py')
exit $LASTEXITCODE
