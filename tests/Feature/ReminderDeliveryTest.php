<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\PrivateReminder;
use App\Services\OwnerSetup;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\Events\NotificationSent;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class ReminderDeliveryTest extends TestCase
{
    use RefreshDatabase;

    public function test_exam_reminders_follow_rescheduling_and_cancellation(): void
    {
        $this->travelTo(Carbon::parse('2026-12-05 09:00', 'Africa/Nairobi'));
        $owner = User::factory()->create();
        app(OwnerSetup::class)->seed($owner);
        $unit = DB::table('units')->where('user_id', $owner->id)->first();
        $data = ['unit_id' => $unit->id, 'title' => 'Exam', 'starts_at' => '2026-12-10T09:00', 'ends_at' => '2026-12-10T11:00', 'status' => 'preparing'];
        $this->actingAs($owner)->post('/manage/examinations', $data)->assertRedirect()->assertSessionHasNoErrors();
        $exam = DB::table('examinations')->where('user_id', $owner->id)->first();
        $this->assertDatabaseHas('reminders', ['related_resource' => 'examinations', 'related_id' => $exam->id, 'status' => 'pending']);
        $this->assertSame('2026-12-09 06:00:00', Carbon::parse(DB::table('reminders')->first()->remind_at)->utc()->format('Y-m-d H:i:s'));
        $this->put('/manage/examinations/'.$exam->id, [...$data, 'starts_at' => '2026-12-11T09:00', 'ends_at' => '2026-12-11T11:00'])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertDatabaseCount('reminders', 1);
        $this->put('/manage/examinations/'.$exam->id, [...$data, 'status' => 'completed'])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertDatabaseCount('reminders', 0);
    }

    public function test_delivery_status_changes_only_after_notification_delivery(): void
    {
        $owner = User::factory()->create();
        $id = DB::table('reminders')->insertGetId(['user_id' => $owner->id, 'title' => 'Private', 'remind_at' => '2026-12-01 09:00:00', 'status' => 'queued', 'created_at' => now(), 'updated_at' => now()]);
        Event::dispatch(new NotificationSent($owner, new PrivateReminder($id), 'database', null));
        $this->assertDatabaseHas('reminders', ['id' => $id, 'status' => 'delivered']);
    }

    public function test_mass_assignment_cannot_change_record_ownership_or_identifier(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $this->actingAs($owner)->post('/manage/tasks', ['id' => 999, 'user_id' => $other->id, 'title' => 'Owned task', 'priority' => 'normal', 'recurrence' => 'none', 'status' => 'pending'])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertDatabaseHas('tasks', ['user_id' => $owner->id, 'title' => 'Owned task']);
        $this->assertDatabaseMissing('tasks', ['user_id' => $other->id]);
        $this->assertDatabaseMissing('tasks', ['id' => 999]);
    }
}
