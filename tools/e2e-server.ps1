$env:DB_CONNECTION='sqlite'
$env:DB_DATABASE=((Resolve-Path '.local').Path.Replace('\','/')+'/e2e.sqlite')
if (!(Test-Path -LiteralPath $env:DB_DATABASE)) {New-Item -ItemType File -Path $env:DB_DATABASE | Out-Null}
php tools/e2e-seed.php
php artisan serve --host=127.0.0.1 --port=8001
