<?php

namespace App\Services;

use App\Models\DomainRecord;
use App\Models\User;
use Carbon\CarbonImmutable as C;
use Illuminate\Support\Facades\DB;

class EventReminderService
{
    public function sync(string $key, DomainRecord $record): void
    {
        $calendar = in_array($key, ['lectures', 'examinations', 'revision-sessions', 'calendar-events']);
        if (! $calendar && ! isset(config("lifeos.$key.fields")['due_on'])) {
            return;
        }
        DB::table('reminders')->where('user_id', $record->user_id)->where('related_resource', $key)->where('related_id', $record->id)->where('status', 'pending')->delete();
        if (in_array($record->status, ['cancelled', 'completed', 'paused', 'archived'])) {
            return;
        }
        if (! $calendar) {
            if ($record->due_on) {
                $due = C::parse($record->due_on.' 09:00:00', User::findOrFail($record->user_id)->timezone);
                if ($due->isFuture()) {
                    $this->insert($record->user_id, $key, $record->id, $due, 1440);
                }
            }

            return;
        }
        $minutes = $record->remind_before_minutes ?? ($key === 'examinations' ? 1440 : 30);
        if ($minutes === 0) {
            return;
        }
        $start = C::parse($record->starts_at, 'UTC');
        $recurrence = $record->recurrence ?? 'none';
        if ($recurrence !== 'none') {
            while ($start->lt(now()) && $start->lt(now()->addYear())) {
                $start = $start->addDays($recurrence === 'weekly' ? 7 : 1);
            }if ($record->repeat_until && $start->gt(C::parse($record->repeat_until, 'Africa/Nairobi')->endOfDay())) {
                return;
            }
        }
        if ($start->isPast()) {
            return;
        }
        $this->insert($record->user_id, $key, $record->id, $start, $minutes);
    }

    public function insert(int $user, string $key, int $id, C $start, int $minutes): void
    {
        DB::table('reminders')->insertOrIgnore(['user_id' => $user, 'title' => 'Scheduled activity reminder', 'related_resource' => $key, 'related_id' => $id, 'occurrence_at' => $start, 'remind_at' => $start->subMinutes($minutes), 'status' => 'pending', 'created_at' => now(), 'updated_at' => now()]);
    }

    public function next(object $reminder): void
    {
        if (! in_array($reminder->related_resource, ['lectures', 'examinations', 'revision-sessions', 'calendar-events']) || ! $reminder->occurrence_at) {
            return;
        }
        $record = DomainRecord::resource($reminder->related_resource)->newQuery()->where('user_id', $reminder->user_id)->find($reminder->related_id);
        if (! $record || in_array($record->status, ['cancelled', 'completed']) || ($record->recurrence ?? 'none') === 'none') {
            return;
        }
        $start = C::parse($reminder->occurrence_at, 'UTC')->addDays($record->recurrence === 'weekly' ? 7 : 1);
        if ($record->repeat_until && $start->gt(C::parse($record->repeat_until, 'Africa/Nairobi')->endOfDay())) {
            return;
        }
        $this->insert($record->user_id, $reminder->related_resource, $record->id, $start, $record->remind_before_minutes ?? 30);
    }
}
