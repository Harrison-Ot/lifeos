<?php

namespace Tests\Feature;

use App\Models\LifestyleDay;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LifestyleTest extends TestCase
{
    use RefreshDatabase;

    private function profile(): array
    {
        return ['pushup_target' => 30, 'pushup_baseline' => 25, 'starting_weight_kg' => 58, 'goal' => 'weight-gain', 'water_target_ml' => 2000, 'weekly_movement_target' => 150, 'water_times' => ['08:00', '12:00', '16:00']];
    }

    public function test_sections_preserve_each_other_and_same_day_saves_replace_values(): void
    {
        $this->travelTo(Carbon::parse('2026-12-05 09:00', 'Africa/Nairobi'));
        $u = User::factory()->create();
        $this->actingAs($u)->post('/fitness/lifestyle/strength', ['date' => '2026-12-05', 'pushups' => 80, 'best_set' => 25, 'squats' => 20, 'movement_minutes' => 30])->assertRedirect()->assertSessionHasNoErrors();
        $this->post('/fitness/lifestyle/water', ['date' => '2026-12-05', 'water_ml' => 500])->assertRedirect()->assertSessionHasNoErrors();
        $this->post('/fitness/lifestyle/water', ['date' => '2026-12-05', 'water_ml' => 750])->assertRedirect()->assertSessionHasNoErrors();
        $this->post('/fitness/lifestyle/food', ['date' => '2026-12-05', 'breakfast' => '2 eggs and oats', 'weight_kg' => 58])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertDatabaseCount('lifestyle_days', 1);
        $this->assertDatabaseHas('lifestyle_days', ['user_id' => $u->id, 'pushups' => 80, 'best_set' => 25, 'water_ml' => 750]);
        $raw = DB::table('lifestyle_days')->first();
        $this->assertStringNotContainsString('2 eggs', $raw->breakfast);
        $this->assertSame('2 eggs and oats', LifestyleDay::first()->breakfast);
    }

    public function test_invalid_strength_and_future_dates_cannot_create_or_corrupt_a_record(): void
    {
        $this->travelTo(Carbon::parse('2026-12-05 09:00', 'Africa/Nairobi'));
        $u = User::factory()->create();
        $this->actingAs($u)->post('/fitness/lifestyle/strength', ['date' => '2026-12-05', 'pushups' => 20, 'best_set' => 25])->assertSessionHasErrors('best_set');
        $this->assertDatabaseCount('lifestyle_days', 0);
        $this->post('/fitness/lifestyle/strength', ['date' => '2026-12-05', 'pushups' => 80, 'best_set' => 25])->assertSessionHasNoErrors();
        $this->post('/fitness/lifestyle/strength', ['date' => '2026-12-05', 'pushups' => 10])->assertSessionHasErrors('best_set');
        $this->assertDatabaseHas('lifestyle_days', ['pushups' => 80, 'best_set' => 25]);
        $this->post('/fitness/lifestyle/water', ['date' => '2026-12-06', 'water_ml' => 200])->assertSessionHasErrors('date');
        $this->post('/fitness/lifestyle/water', ['date' => '2026-12-05', 'water_ml' => -1])->assertSessionHasErrors('water_ml');
        $this->post('/fitness/lifestyle/strength', ['date' => '2026-12-04'])->assertSessionHasErrors('pushups');
    }

    public function test_lifestyle_pages_and_changes_are_owner_scoped_and_private_exports_are_explicit(): void
    {
        $this->withoutVite();
        $this->travelTo(Carbon::parse('2026-12-05 09:00', 'Africa/Nairobi'));
        $u = User::factory()->create();
        $other = User::factory()->create();
        $this->actingAs($u)->post('/fitness/lifestyle/food', ['date' => '2026-12-05', 'dinner' => 'Private food note'])->assertSessionHasNoErrors();
        $this->actingAs($other)->get('/fitness')->assertOk()->assertInertia(fn (Assert $p) => $p->has('lifestyle', 0));
        $this->delete('/fitness/lifestyle/2026-12-05', ['confirmation' => 'DELETE'])->assertRedirect();
        $this->assertDatabaseCount('lifestyle_days', 1);
        $normal = $this->actingAs($u)->post('/settings/export', ['password' => 'password', 'include_sensitive' => false])->assertOk();
        $this->assertStringNotContainsString('Private food note', $normal->streamedContent());
        $private = $this->post('/settings/export', ['password' => 'password', 'include_sensitive' => true])->assertOk();
        $this->assertStringContainsString('Private food note', $private->streamedContent());
    }

    public function test_personal_goals_validate_times_and_water_reminders_are_repeat_safe_and_cancellable(): void
    {
        $this->travelTo(Carbon::parse('2026-12-05 09:00', 'Africa/Nairobi'));
        $u = User::factory()->create();
        $this->actingAs($u)->put('/fitness/preferences', $this->profile())->assertRedirect()->assertSessionHasNoErrors();
        $this->assertDatabaseHas('lifestyle_preferences', ['user_id' => $u->id, 'pushup_target' => 30, 'pushup_baseline' => 25]);
        $this->post('/fitness/water-reminders')->assertSessionHasNoErrors();
        $this->post('/fitness/water-reminders')->assertSessionHasNoErrors();
        $this->assertSame(2, DB::table('reminders')->where('related_resource', 'water-break')->count());
        $this->assertDatabaseHas('reminders', ['remind_at' => '2026-12-05 09:00:00', 'status' => 'pending']);
        $this->put('/fitness/preferences', [...$this->profile(), 'water_times' => ['08:00', '08:00']])->assertSessionHasErrors('water_times.0');
        $this->delete('/fitness/water-reminders')->assertRedirect();
        $this->assertSame(0, DB::table('reminders')->where('related_resource', 'water-break')->count());
    }

    public function test_profile_is_private_and_lifestyle_data_is_removed_with_account(): void
    {
        $this->withoutVite();
        $u = User::factory()->create();
        $other = User::factory()->create();
        $this->actingAs($u)->put('/fitness/preferences', $this->profile())->assertSessionHasNoErrors();
        $this->actingAs($other)->get('/fitness')->assertInertia(fn (Assert $p) => $p->where('healthProfile', null));
        $this->actingAs($u)->post('/fitness/lifestyle/food', ['date' => '2026-12-01', 'weight_kg' => 58])->assertSessionHasNoErrors();
        $this->delete('/settings/account', ['password' => 'password', 'confirmation' => 'DELETE MY ACCOUNT'])->assertRedirect('/login');
        $this->assertDatabaseCount('lifestyle_preferences', 0);
        $this->assertDatabaseCount('lifestyle_days', 0);
    }
}
