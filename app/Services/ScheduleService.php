<?php

namespace App\Services;

use App\Models\DomainRecord;
use App\Models\User;
use Carbon\CarbonImmutable as C;
use Illuminate\Validation\ValidationException;

class ScheduleService
{
    public function events(int $user, string $from, string $to): array
    {
        $timezone = User::findOrFail($user)->timezone;
        $out = [];
        foreach (['lectures', 'examinations', 'revision-sessions', 'calendar-events'] as $key) {
            $rows = DomainRecord::resource($key)->newQuery()->where('user_id', $user)->where('starts_at', '<', $to)->where('status', '!=', 'cancelled')->get();
            foreach ($rows as $row) {
                $s = C::parse($row->starts_at, 'UTC')->setTimezone($timezone);
                $e = C::parse($row->ends_at, 'UTC')->setTimezone($timezone);
                $rec = $row->recurrence ?? 'none';
                $last = $row->repeat_until ? C::parse($row->repeat_until, $timezone)->endOfDay()->utc() : $s;
                if ($rec !== 'none' && $s->lt(C::parse($from, 'UTC')->subDays(8))) {
                    $days = (int) $s->diffInDays(C::parse($from, 'UTC')->subDays(8));
                    $jump = $rec === 'weekly' ? intdiv($days, 7) * 7 : $days;
                    $s = $s->addDays($jump);
                    $e = $e->addDays($jump);
                }
                for ($i = 0; $i < 400 && $s->lt(C::parse($to, 'UTC')); $i++) {
                    if ($e->gt(C::parse($from, 'UTC'))) {
                        $out[] = ['id' => $row->id, 'resource' => $key, 'title' => $row->title, 'starts_at' => $s->toIso8601String(), 'ends_at' => $e->toIso8601String()];
                    }
                    if ($rec === 'none') {
                        break;
                    }$s = $s->addDays($rec === 'weekly' ? 7 : 1);
                    $e = $e->addDays($rec === 'weekly' ? 7 : 1);
                    if ($s->gt($last)) {
                        break;
                    }
                }
            }
        }

        return $out;
    }

    public function assertAvailable(int $user, array $data, string $resource, ?int $id = null): void
    {
        $timezone = User::findOrFail($user)->timezone;
        $start = C::parse($data['starts_at'], 'UTC')->setTimezone($timezone);
        $end = C::parse($data['ends_at'], 'UTC')->setTimezone($timezone);
        $rec = $data['recurrence'] ?? 'none';
        $last = $rec === 'none' ? $start : C::parse($data['repeat_until'], $timezone)->endOfDay()->utc();
        if ($last->gt($start->addYear())) {
            throw ValidationException::withMessages(['repeat_until' => 'Limit recurring schedules to one year.']);
        }
        $events = $this->events($user, $start->utc()->toDateTimeString(), $last->addDays(2)->utc()->toDateTimeString());
        do {
            foreach ($events as $event) {
                if (! ($event['resource'] === $resource && $event['id'] === $id) && $start->lt(C::parse($event['ends_at'])) && $end->gt(C::parse($event['starts_at']))) {
                    throw ValidationException::withMessages(['starts_at' => 'This time overlaps an existing commitment.']);
                }
            }if ($rec === 'none') {
                break;
            }$start = $start->addDays($rec === 'weekly' ? 7 : 1);
            $end = $end->addDays($rec === 'weekly' ? 7 : 1);
        } while ($start->lte($last));
    }

    public function suggestions(int $user): array
    {
        $preferences = User::findOrFail($user);
        $today = C::now($preferences->timezone)->startOfDay();
        $busy = $this->events($user, $today->utc()->toDateTimeString(), $today->addDays(7)->utc()->toDateTimeString());
        $units = DomainRecord::resource('units')->newQuery()->where('user_id', $user)->where('status', 'active')->get();
        $ranked = $units->map(function ($u) {
            $topics = DomainRecord::resource('study-topics')->newQuery()->where('unit_id', $u->id)->where('completed', false)->count();
            $exam = DomainRecord::resource('examinations')->newQuery()->where('unit_id', $u->id)->where('starts_at', '>', now())->orderBy('starts_at')->first();
            $days = $exam ? max(1, now()->diffInDays(C::parse($exam->starts_at))) : 60;
            $minutes = DomainRecord::resource('revision-sessions')->newQuery()->where('unit_id', $u->id)->where('status', 'completed')->sum('minutes');

            return ['unit_id' => $u->id, 'title' => 'Revise '.$u->name, 'score' => round(($u->difficulty * 2 + $topics + 1) / $days / (1 + $minutes / 120), 3)];
        })->sortByDesc('score')->values();
        if ($ranked->isEmpty()) {
            return [];
        } $out = [];
        $index = 0;
        for ($d = 0; $d < 7; $d++) {
            $day = $today->addDays($d);
            if ($day->isSunday()) {
                continue;
            }
            $end = $day->setTimeFromTimeString($preferences->study_end);
            $count = 0;
            for ($s = $day->setTimeFromTimeString($preferences->study_start); $s->addHour()->lte($end) && $count < 3; $s = $s->addHour()) {
                $e = $s->addHour();
                if ($s->isPast()) {
                    continue;
                }$conflict = false;
                foreach ($busy as $b) {
                    if ($s->lt(C::parse($b['ends_at'])) && $e->gt(C::parse($b['starts_at']))) {
                        $conflict = true;
                    }
                }
                foreach (DomainRecord::resource('routines')->newQuery()->where('user_id', $user)->get() as $routine) {
                    if (! str_contains(strtolower($routine->days), strtolower($day->format('D')))) {
                        continue;
                    }$rs = $day->setTimeFromTimeString($routine->time);
                    if ($s->lt($rs->addMinutes($routine->duration_minutes)) && $e->gt($rs)) {
                        $conflict = true;
                    }
                }
                if (! $conflict) {
                    $out[] = [...$ranked[$index++ % $ranked->count()], 'starts_at' => $s->format('Y-m-d\TH:i'), 'ends_at' => $e->format('Y-m-d\TH:i')];
                    $count++;
                }
            }
        }

        return $out;
    }
}
