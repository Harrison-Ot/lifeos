$ErrorActionPreference = 'Stop'
$projectPath = Split-Path -Parent $PSScriptRoot
$pgControl = Join-Path $projectPath '.local\postgres\pgsql\bin\pg_ctl.exe'
$dataPath = Join-Path $projectPath '.local\pgdata'
if (!(Test-Path -LiteralPath $pgControl)) { throw 'Portable PostgreSQL is not installed. Configure an existing PostgreSQL server in .env instead.' }
& $pgControl -D $dataPath status
if ($LASTEXITCODE -ne 0) {
    & $pgControl -D $dataPath -l (Join-Path $projectPath '.local\postgres.log') -o '-p 5433 -h 127.0.0.1' start
}
