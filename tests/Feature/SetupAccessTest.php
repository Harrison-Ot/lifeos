<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SetupAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_local_owner_setup_creates_editable_defaults_and_closes_registration(): void
    {
        $this->app->detectEnvironment(fn () => 'local');
        $this->withoutVite();
        $this->withSession(['_token' => 'setup-csrf'])->post('/setup', ['_token' => 'setup-csrf', 'name' => 'Owner', 'email' => 'owner@example.test', 'password' => 'a-strong-password-123', 'password_confirmation' => 'a-strong-password-123'])->assertRedirect('/')->assertSessionHasNoErrors();
        $this->assertAuthenticated();
        $this->assertDatabaseHas('users', ['email' => 'owner@example.test']);
        $this->assertDatabaseCount('units', 7);
        $this->get('/setup')->assertRedirect('/');
    }

    public function test_remote_clients_cannot_claim_an_empty_local_workspace(): void
    {
        $this->app->detectEnvironment(fn () => 'local');
        $this->withSession(['_token' => 'setup-csrf'])->withServerVariables(['REMOTE_ADDR' => '203.0.113.20'])->post('/setup', ['_token' => 'setup-csrf', 'name' => 'Attacker', 'email' => 'other@example.test', 'password' => 'a-strong-password-123', 'password_confirmation' => 'a-strong-password-123'])->assertNotFound();
        $this->assertDatabaseCount('users', 0);
    }

    public function test_production_requests_require_https(): void
    {
        $this->app->detectEnvironment(fn () => 'production');
        $this->get('/login')->assertStatus(400);
    }
}
