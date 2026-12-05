<?php

namespace App\Http\Controllers;

use App\Models\LifestyleDay;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class LifestyleController extends Controller
{
    public function save(Request $request, string $section): RedirectResponse
    {
        $rules = match ($section) {
            'strength' => ['pushups' => 'nullable|integer|min:0|max:2000', 'best_set' => 'nullable|integer|min:0|max:500', 'squats' => 'nullable|integer|min:0|max:2000', 'plank_seconds' => 'nullable|integer|min:0|max:3600', 'movement_minutes' => 'nullable|integer|min:0|max:1440'],
            'water' => ['water_ml' => 'required|integer|min:0|max:10000'],
            'food' => ['breakfast' => 'nullable|string|max:3000', 'lunch' => 'nullable|string|max:3000', 'dinner' => 'nullable|string|max:3000', 'snacks' => 'nullable|string|max:3000', 'weight_kg' => 'nullable|numeric|min:20|max:400'],
            default => abort(404),
        };
        $data = $request->validate(['date' => 'required|date_format:Y-m-d|before_or_equal:'.now()->timezone($request->user()->timezone ?? 'Africa/Nairobi')->toDateString(), ...$rules]);
        if ($section !== 'water' && ! count(array_filter(array_diff_key($data, ['date' => true]), fn ($v) => $v !== null && $v !== ''))) {
            throw ValidationException::withMessages([$section === 'strength' ? 'pushups' : 'breakfast' => 'Enter at least one value for this check-in.']);
        }
        DB::transaction(function () use ($request, $data) {
            DB::table('users')->where('id', $request->user()->id)->lockForUpdate()->first();
            $day = LifestyleDay::where('user_id', $request->user()->id)->where('date', $data['date'])->first() ?? new LifestyleDay;
            $day->fill($data);
            if ($day->best_set !== null && $day->pushups !== null && $day->best_set > $day->pushups) {
                throw ValidationException::withMessages(['best_set' => 'Your best set cannot exceed the total push-ups recorded.']);
            }
            $day->user_id = $request->user()->id;
            $day->save();
        });

        return back()->with('success', 'Check-in saved.');
    }

    public function preferences(Request $request): RedirectResponse
    {
        $data = $request->validate(['pushup_target' => 'required|integer|min:1|max:500', 'pushup_baseline' => 'nullable|integer|min:0|max:500', 'water_target_ml' => 'required|integer|min:500|max:5000', 'weekly_movement_target' => 'required|integer|min:1|max:1500', 'starting_weight_kg' => 'nullable|numeric|min:20|max:400', 'goal' => 'required|in:strength,general,weight-gain', 'water_times' => 'present|array|max:12', 'water_times.*' => 'required|date_format:H:i|distinct']);
        $data['water_times'] = json_encode($data['water_times']);
        DB::transaction(function () use ($request, $data) {
            DB::table('users')->where('id', $request->user()->id)->lockForUpdate()->first();
            DB::table('lifestyle_preferences')->updateOrInsert(['user_id' => $request->user()->id], [...$data, 'created_at' => now(), 'updated_at' => now()]);
        });

        return back()->with('success', 'Personal targets saved.');
    }

    public function reminders(Request $request): RedirectResponse
    {
        $u = $request->user();
        $timezone = $u->timezone ?? 'Africa/Nairobi';
        $today = CarbonImmutable::now($timezone)->startOfDay();
        $profile = DB::table('lifestyle_preferences')->where('user_id', $u->id)->first();
        $times = $profile?->water_times ? json_decode($profile->water_times, true) : ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'];
        $count = 0;
        DB::transaction(function () use ($u, $today, $times, &$count) {
            DB::table('users')->where('id', $u->id)->lockForUpdate()->first();
            DB::table('reminders')->where('user_id', $u->id)->where('related_resource', 'water-break')->where('status', 'pending')->whereBetween('occurrence_at', [$today->utc()->toDateTimeString(), $today->addDay()->utc()->toDateTimeString()])->delete();
            foreach ($times as $time) {
                $at = $today->setTimeFromTimeString($time)->utc();
                if ($at->isPast()) {
                    continue;
                }
                $count += DB::table('reminders')->insertOrIgnore(['user_id' => $u->id, 'title' => 'Water break', 'related_resource' => 'water-break', 'related_id' => 0, 'occurrence_at' => $at, 'remind_at' => $at, 'status' => 'pending', 'created_at' => now(), 'updated_at' => now()]);
            }
        });

        return back()->with('success', $count ? 'Today’s remaining water breaks are scheduled.' : 'No future water breaks to schedule today.');
    }

    public function cancelReminders(Request $request): RedirectResponse
    {
        DB::table('reminders')->where('user_id', $request->user()->id)->where('related_resource', 'water-break')->where('status', 'pending')->delete();

        return back()->with('success', 'Pending water breaks cancelled.');
    }

    public function destroy(Request $request, string $date): RedirectResponse
    {
        Validator::make(['date' => $date], ['date' => 'required|date_format:Y-m-d'])->validate();
        $request->validate(['confirmation' => 'required|in:DELETE']);
        LifestyleDay::where('user_id', $request->user()->id)->where('date', $date)->delete();

        return back()->with('success', 'Lifestyle check-in deleted.');
    }
}
