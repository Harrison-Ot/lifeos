<?php

namespace Tests\Feature;

use App\Models\DomainRecord;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class ReportControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_learning_reports_show_only_owned_goal_progress(): void
    {
        $this->withoutVite();
        $owner = User::factory()->create();
        $other = User::factory()->create();
        foreach ([$owner, $other] as $user) {
            $goal = DomainRecord::resource('learning-goals');
            $goal->fill(['title' => 'Learning '.$user->id, 'weekly_target_minutes' => 120, 'status' => 'active']);
            $goal->user_id = $user->id;
            $goal->save();
            $topic = DomainRecord::resource('learning-topics');
            $topic->fill(['learning_goal_id' => $goal->id, 'title' => 'Exercise', 'completed' => true]);
            $topic->user_id = $user->id;
            $topic->save();
        }
        $this->actingAs($owner)->get('/reports?month=2026-12')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page->component('Reports')->has('learning', 1)->where('learning.0.title', 'Learning '.$owner->id)->where('learning.0.completed_topics', 1)->where('learning.0.topics', 1));
    }
}
