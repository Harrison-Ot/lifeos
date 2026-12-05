<?php

namespace App\Http\Controllers;

use App\Models\LifestyleDay;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class StepController extends Controller
{
    public function index(Request $request): Response
    {
        $today = now()->timezone($request->user()->timezone ?? 'Africa/Nairobi')->toDateString();

        return Inertia::render('Fitness', [
            'lifestyle' => LifestyleDay::where('user_id', $request->user()->id)->where('date', '>=', now()->subDays(90)->toDateString())->orderBy('date')->get(),
            'healthProfile' => DB::table('lifestyle_preferences')->where('user_id', $request->user()->id)->first(),
            'today' => $today, 'goal' => $request->user()->step_goal,
            'history' => DB::table('daily_steps')->where('user_id', $request->user()->id)->where('date', '>=', now()->subDays(365)->toDateString())->orderByDesc('date')->get(['date', 'steps']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate(['date' => 'required|date_format:Y-m-d|before_or_equal:'.now()->timezone($request->user()->timezone ?? 'Africa/Nairobi')->toDateString(), 'steps' => 'required|integer|min:0|max:200000']);
        DB::transaction(function () use ($request, $data) {
            DB::table('users')->where('id', $request->user()->id)->lockForUpdate()->first();
            $query = DB::table('daily_steps')->where('user_id', $request->user()->id)->where('date', $data['date']);
            if ($query->exists()) {
                $query->update(['steps' => $data['steps'], 'updated_at' => now()]);
            } else {
                DB::table('daily_steps')->insert([...$data, 'user_id' => $request->user()->id, 'created_at' => now(), 'updated_at' => now()]);
            }
        });

        return back()->with('success', 'Daily steps saved.');
    }

    public function destroy(Request $request, string $date): RedirectResponse
    {
        $request->validate(['confirmation' => 'required|in:DELETE']);
        DB::table('daily_steps')->where('user_id', $request->user()->id)->where('date', $date)->delete();

        return back()->with('success', 'Step record deleted.');
    }
}
