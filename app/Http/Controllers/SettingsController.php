<?php

namespace App\Http\Controllers;

use App\Models\DomainRecord;
use App\Models\LifestyleDay;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class SettingsController extends Controller
{
    public function index(Request $r)
    {
        return Inertia::render('Settings', ['preferences' => $r->user()->only('name', 'timezone', 'step_goal', 'quiet_start', 'quiet_end', 'date_format', 'time_format', 'study_start', 'study_end')]);
    }

    public function update(Request $r)
    {
        $d = $r->validate(['name' => 'required|string|max:100', 'timezone' => 'required|timezone', 'step_goal' => 'required|integer|min:1|max:100000', 'quiet_start' => 'required|date_format:H:i', 'quiet_end' => 'required|date_format:H:i', 'date_format' => 'required|in:short,medium,long', 'time_format' => 'required|in:12,24', 'study_start' => 'required|date_format:H:i', 'study_end' => 'required|date_format:H:i|after:study_start']);
        $r->user()->forceFill($d)->save();

        return back()->with('success', 'Preferences updated.');
    }

    public function export(Request $r)
    {
        $r->validate(['password' => 'required|current_password:web', 'include_sensitive' => 'required|boolean']);
        $u = $r->user()->id;
        $data = [];
        foreach (config('lifeos') as $key => $config) {
            if (in_array($config['group'], ['Wellness', 'Spiritual']) && ! $r->boolean('include_sensitive')) {
                continue;
            }$data[$key] = DomainRecord::resource($key)->newQuery()->where('user_id', $u)->get()->toArray();
        }foreach (['financial_transactions', 'debts', 'debt_repayments', 'savings_contributions', 'daily_steps'] as $table) {
            $data[$table] = DB::table($table)->where('user_id', $u)->get();
        }

        if ($r->boolean('include_sensitive')) {
            $data['lifestyle_days'] = LifestyleDay::where('user_id', $u)->get();
            $data['lifestyle_preferences'] = DB::table('lifestyle_preferences')->where('user_id', $u)->get();
        }

        return response()->streamDownload(fn () => print (json_encode($data, JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR)), 'lifeos-export.json', ['Content-Type' => 'application/json', 'Cache-Control' => 'no-store']);
    }

    public function destroy(Request $r)
    {
        $r->validate(['password' => 'required|current_password:web', 'confirmation' => 'required|in:DELETE MY ACCOUNT']);
        $user = $r->user();
        Auth::logout();
        DB::transaction(function () use ($user) {
            DB::table('personal_access_tokens')->where('tokenable_type', get_class($user))->where('tokenable_id', $user->id)->delete();
            $user->notifications()->delete();
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
            DB::table('sessions')->where('user_id', $user->id)->delete();
            foreach (['debt_repayment_schedules', 'debt_repayments', 'debts', 'savings_contributions', 'financial_transactions'] as $table) {
                if ($table === 'financial_transactions') {
                    DB::table($table)->where('user_id', $user->id)->update(['reversal_of' => null]);
                }DB::table($table)->where('user_id', $user->id)->delete();
            }foreach (array_reverse(config('lifeos')) as $config) {
                DB::table($config['table'])->where('user_id', $user->id)->delete();
            }$user->delete();
        });
        $r->session()->invalidate();
        $r->session()->regenerateToken();
        Inertia::clearHistory();

        return redirect('/login');
    }
}
