<?php

namespace App\Http\Controllers;

use App\Models\DomainRecord as R;
use App\Services\FinanceService;
use App\Services\ScheduleService;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function __invoke(Request $r, ScheduleService $schedule, FinanceService $finance)
    {
        $u = $r->user()->id;
        $today = now()->timezone($r->user()->timezone)->startOfDay();
        $get = fn ($k) => R::resource($k)->newQuery()->where('user_id', $u);
        $units = $get('units')->where('status', 'active')->get()->map(function ($unit) use ($get) {
            $q = $get('study-topics')->where('unit_id', $unit->id);
            $unit->topics = $q->count();
            $unit->completed_topics = (clone $q)->where('completed', true)->count();

            return $unit;
        });
        $series = [];
        for ($i = 6; $i >= 0; $i--) {
            $d = $today->copy()->subDays($i);
            $series[] = ['day' => $d->format('D'), 'revision' => (int) $get('revision-sessions')->where('status', 'completed')->whereDate('starts_at', $d->toDateString())->sum('minutes'), 'coding' => (int) $get('coding-sessions')->where('date', $d->toDateString())->sum('minutes')];
        }

        return Inertia::render('Dashboard', ['today' => $today->toDateString(), 'agenda' => $schedule->events($u, $today->copy()->utc()->toDateTimeString(), $today->copy()->addDay()->utc()->toDateTimeString()), 'units' => $units, 'exams' => $get('examinations')->where('status', '!=', 'completed')->where('starts_at', '>=', now())->orderBy('starts_at')->limit(7)->get(), 'tasks' => $get('tasks')->where('status', 'pending')->orderBy('due_on')->limit(5)->get(), 'codingTasks' => $get('project-tasks')->where('status', 'pending')->limit(4)->get(), 'routines' => $get('routines')->get()->filter(fn ($routine) => str_contains(strtolower($routine->days), strtolower($today->format('D'))))->values(), 'routineCompletions' => $get('routine-completions')->where('date', $today->toDateString())->pluck('routine_id'), 'projects' => $get('projects')->where('status', 'active')->count(), 'steps' => (int) DB::table('activity_records')->where('user_id', $u)->where('date', $today->toDateString())->max('steps'), 'stepGoal' => $r->user()->step_goal, 'finance' => $finance->summary($u, $today->copy()->startOfMonth()->toDateString(), $today->copy()->endOfMonth()->toDateString()), 'series' => $series, 'notifications' => $r->user()->unreadNotifications()->limit(10)->get(['id', 'data', 'created_at'])]);
    }

    public function planner(Request $r, ScheduleService $s)
    {
        $d = $r->validate(['date' => 'nullable|date_format:Y-m-d', 'view' => 'nullable|in:week,month']);
        $view = $d['view'] ?? 'week';
        $anchor = CarbonImmutable::parse($d['date'] ?? now()->toDateString(), $r->user()->timezone);
        $start = $view === 'month' ? $anchor->startOfMonth()->startOfWeek() : $anchor->startOfWeek();
        $end = $view === 'month' ? $anchor->endOfMonth()->endOfWeek()->addDay()->startOfDay() : $start->addDays(7);

        return Inertia::render('Planner', ['events' => $s->events($r->user()->id, $start->utc()->toDateTimeString(), $end->utc()->toDateTimeString()), 'suggestions' => $s->suggestions($r->user()->id), 'week' => $start->toDateString(), 'anchor' => $anchor->toDateString(), 'view' => $view, 'dayCount' => (int) $start->diffInDays($end)]);
    }

    public function fitness(Request $r)
    {
        $u = $r->user()->id;

        return Inertia::render('Fitness', ['goal' => $r->user()->step_goal, 'history' => DB::table('activity_records')->where('user_id', $u)->selectRaw('date, MAX(steps) as steps')->groupBy('date')->orderByDesc('date')->limit(90)->get(), 'devices' => DB::table('connected_devices')->where('user_id', $u)->get(['id', 'name', 'last_sync_at', 'revoked_at'])]);
    }
}
