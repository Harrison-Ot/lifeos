<?php

namespace App\Http\Controllers;

use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ReportController extends Controller
{
    public function __invoke(Request $r)
    {
        $d = $r->validate(['month' => 'nullable|date_format:Y-m']);
        $month = CarbonImmutable::parse(($d['month'] ?? now()->format('Y-m')).'-01');
        $u = $r->user()->id;
        $from = $month->toDateString();
        $to = $month->endOfMonth()->toDateString();
        $units = DB::table('units')->where('user_id', $u)->get()->map(function ($unit) use ($from, $to) {
            $q = DB::table('study_topics')->where('unit_id', $unit->id);
            $unit->topics = $q->count();
            $unit->completed = (clone $q)->where('completed', true)->count();
            $unit->revision_minutes = (int) DB::table('revision_sessions')->where('unit_id', $unit->id)->where('status', 'completed')->whereBetween('starts_at', [$from.' 00:00:00', $to.' 23:59:59'])->sum('minutes');

            return $unit;
        });
        $projects = DB::table('projects')->where('user_id', $u)->get()->map(function ($project) use ($from, $to) {
            $tasks = DB::table('project_tasks')->where('project_id', $project->id);
            $project->tasks = $tasks->count();
            $project->completed = (clone $tasks)->where('status', 'completed')->count();
            $project->milestones = DB::table('project_milestones')->where('project_id', $project->id)->where('status', 'completed')->count();
            $project->coding_minutes = (int) DB::table('coding_sessions')->where('project_id', $project->id)->whereBetween('date', [$from, $to])->sum('minutes');

            return $project;
        });
        $wellness = DB::table('wellness_entries')->where('user_id', $u)->whereBetween('date', [$from, $to])->orderBy('date')->get(['date', 'sleep_minutes', 'exercise_minutes', 'mood']);
        $steps = DB::table('activity_records')->where('user_id', $u)->whereBetween('date', [$from, $to])->selectRaw('date, MAX(steps) as steps')->groupBy('date')->orderBy('date')->get();
        $learning = DB::table('learning_goals')->where('user_id', $u)->get()->map(function ($goal) {
            $topics = DB::table('learning_topics')->where('learning_goal_id', $goal->id);
            $goal->topics = $topics->count();
            $goal->completed_topics = (clone $topics)->where('completed', true)->count();

            return $goal;
        });

        return Inertia::render('Reports', ['month' => $month->format('Y-m'), 'units' => $units, 'projects' => $projects, 'wellness' => $wellness, 'activity' => $steps, 'learning' => $learning]);
    }
}
