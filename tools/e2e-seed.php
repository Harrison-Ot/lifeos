<?php

use App\Models\User;
use App\Services\OwnerSetup;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\Artisan;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
if (! str_ends_with(config('database.connections.sqlite.database'), '.local/e2e.sqlite')) {
    throw new RuntimeException('E2E requires isolated .local/e2e.sqlite');
}
Artisan::call('migrate:fresh', ['--force' => true]);
$password = bin2hex(random_bytes(16));
$user = User::firstOrCreate(['email' => 'e2e@example.test'], ['name' => 'Harrison', 'password' => $password]);
$user->password = $password;
$user->save();
app(OwnerSetup::class)->seed($user);
file_put_contents(__DIR__.'/../.local/e2e.json', json_encode(['email' => $user->email, 'password' => $password]));
