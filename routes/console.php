<?php

use App\Models\User;
use App\Services\OwnerSetup;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('lifeos:owner {email} {--name=Harrison}', function () {
    $email = $this->argument('email');
    if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $this->error('Enter a valid email.');

        return 1;
    }
    if (User::exists()) {
        $this->error('An owner already exists. Public registration is disabled.');

        return 1;
    }
    $password = $this->secret('Choose a password (at least 12 characters)');
    if (strlen($password ?? '') < 12) {
        $this->error('Password too short.');

        return 1;
    }
    $user = User::create(['name' => $this->option('name'), 'email' => $email, 'password' => $password]);
    app(OwnerSetup::class)->seed($user);
    $this->info('Owner and editable defaults created.');
});
Schedule::command('lifeos:reminders')->everyMinute()->withoutOverlapping();
