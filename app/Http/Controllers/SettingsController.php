<?php

namespace App\Http\Controllers;

use App\Models\DomainRecord;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class SettingsController extends Controller
{
    public function index(Request $r)
    {
        return Inertia::render('Settings', ['preferences' => $r->user()->only('name', 'timezone', 'step_goal', 'quiet_start', 'quiet_end', 'date_format', 'time_format', 'study_start', 'study_end'), 'token' => $r->session()->get('new_token')]);
    }

    public function update(Request $r)
    {
        $d = $r->validate(['name' => 'required|string|max:100', 'timezone' => 'required|timezone', 'step_goal' => 'required|integer|min:1|max:100000', 'quiet_start' => 'required|date_format:H:i', 'quiet_end' => 'required|date_format:H:i', 'date_format' => 'required|in:short,medium,long', 'time_format' => 'required|in:12,24', 'study_start' => 'required|date_format:H:i', 'study_end' => 'required|date_format:H:i|after:study_start']);
        $r->user()->forceFill($d)->save();

        return back()->with('success', 'Preferences updated.');
    }

    public function token(Request $r)
    {
        $r->validate(['password' => 'required|current_password:web']);
        $token = $r->user()->createToken('Android companion', ['activity:read', 'activity:write'], now()->addDays(90));

        return back()->with('new_token', $token->plainTextToken)->with('success', 'Copy this token now. It expires in 90 days.');
    }

    public function revoke(Request $r, int $id)
    {
        DB::transaction(function () use ($r, $id) {
            $d = DB::table('connected_devices')->where('user_id', $r->user()->id)->where('id', $id)->first();
            abort_unless($d, 404);
            $r->user()->tokens()->where('id', $d->token_id)->delete();
            DB::table('connected_devices')->where('id', $id)->update(['revoked_at' => now()]);
        });

        return back()->with('success', 'Device access revoked.');
    }

    public function deleteActivity(Request $r)
    {
        $r->validate(['password' => 'required|current_password:web']);
        DB::table('activity_records')->where('user_id', $r->user()->id)->delete();

        return back()->with('success', 'Activity history deleted.');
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
        }foreach (['financial_transactions', 'debts', 'debt_repayments', 'savings_contributions', 'activity_records'] as $table) {
            $data[$table] = DB::table($table)->where('user_id', $u)->get();
        }

        return response()->streamDownload(fn () => print (json_encode($data, JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR)), 'lifeos-export.json', ['Content-Type' => 'application/json', 'Cache-Control' => 'no-store']);
    }

    public function destroy(Request $r)
    {
        $r->validate(['password' => 'required|current_password:web', 'confirmation' => 'required|in:DELETE MY ACCOUNT']);
        $user = $r->user();
        Auth::logout();
        DB::transaction(function () use ($user) {
            $user->tokens()->delete();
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
