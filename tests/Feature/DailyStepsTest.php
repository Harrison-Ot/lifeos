<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class DailyStepsTest extends TestCase
{
    use RefreshDatabase;

    public function test_watch_totals_replace_a_day_and_remain_private(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $date = now()->timezone('Africa/Nairobi')->toDateString();
        $this->actingAs($user)->post('/fitness', ['date' => $date, 'steps' => 8200, 'user_id' => $other->id])->assertRedirect()->assertSessionHasNoErrors();
        $this->post('/fitness', ['date' => $date, 'steps' => 9100])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertDatabaseCount('daily_steps', 1);
        $this->assertDatabaseHas('daily_steps', ['user_id' => $user->id, 'steps' => 9100]);
        $this->actingAs($other)->delete('/fitness/'.$date, ['confirmation' => 'DELETE'])->assertRedirect();
        $this->assertDatabaseCount('daily_steps', 1);
        $this->withoutVite()->get('/fitness')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page->has('history', 0));
    }

    public function test_invalid_counts_and_future_days_are_rejected(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->post('/fitness', ['date' => now()->addDays(2)->toDateString(), 'steps' => 300])->assertSessionHasErrors('date');
        $this->post('/fitness', ['date' => now()->toDateString(), 'steps' => -2])->assertSessionHasErrors('steps');
        $this->assertDatabaseCount('daily_steps', 0);
    }

    public function test_old_device_routes_are_retired_and_steps_require_login(): void
    {
        $this->get('/fitness')->assertRedirect('/login');
        $this->postJson('/api/activity/sync', [])->assertNotFound();
        $this->postJson('/api/devices', [])->assertNotFound();
    }

    public function test_steps_are_exported_and_deleted_with_the_account(): void
    {
        $user = User::factory()->create();
        DB::table('daily_steps')->insert(['user_id' => $user->id, 'date' => '2026-12-01', 'steps' => 8000, 'created_at' => now(), 'updated_at' => now()]);
        $this->actingAs($user)->post('/settings/export', ['password' => 'password', 'include_sensitive' => false])->assertOk()->assertDownload('lifeos-export.json');
        $this->delete('/settings/account', ['password' => 'password', 'confirmation' => 'DELETE MY ACCOUNT'])->assertRedirect('/login');
        $this->assertDatabaseCount('daily_steps', 0);
    }
}
