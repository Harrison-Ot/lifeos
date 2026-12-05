<?php

namespace App\Http\Controllers;

use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\PersonalAccessToken;

class ActivityController extends Controller
{
    private function token(Request $r, string $ability): int
    {
        $token = $r->bearerToken() ? PersonalAccessToken::findToken($r->bearerToken()) : null;
        abort_unless($token && $token->tokenable_id === $r->user()->id && (! $token->expires_at || $token->expires_at->isFuture()), 401);
        abort_unless($token->can($ability), 403);

        return $token->id;
    }

    public function register(Request $r)
    {
        $token = $this->token($r, 'activity:write');
        $d = $r->validate(['name' => 'required|string|max:100', 'device_key' => 'required|uuid']);
        $device = DB::transaction(function () use ($r, $d, $token) {
            DB::table('users')->where('id', $r->user()->id)->lockForUpdate()->first();
            $existing = DB::table('connected_devices')->where('user_id', $r->user()->id)->where('device_key', $d['device_key'])->first();
            if ($existing) {
                abort_if($existing->revoked_at !== null, 403, 'Register with a new device key after revocation.');
                abort_unless($existing->token_id === $token, 403);

                return $existing->id;
            }

            return DB::table('connected_devices')->insertGetId([...$d, 'user_id' => $r->user()->id, 'token_id' => $token, 'created_at' => now(), 'updated_at' => now()]);
        });

        return response()->json(['device_id' => $device]);
    }

    public function sync(Request $r)
    {
        $token = $this->token($r, 'activity:write');
        $d = $r->validate(['device_id' => 'required|integer', 'records' => 'required|array|max:100', 'records.*.source' => 'required|in:health-connect,step-sensor', 'records.*.date' => 'required|date_format:Y-m-d|before_or_equal:'.now()->timezone('Africa/Nairobi')->toDateString(), 'records.*.steps' => 'required|integer|min:0|max:200000', 'records.*.recorded_at' => 'required|date|before_or_equal:'.now()->addMinutes(5)->toIso8601String()]);
        DB::transaction(function () use ($r, $d, $token) {
            $device = DB::table('connected_devices')->where('id', $d['device_id'])->where('user_id', $r->user()->id)->where('token_id', $token)->whereNull('revoked_at')->lockForUpdate()->first();
            abort_unless($device, 403);
            foreach ($d['records'] as $record) {
                $key = ['connected_device_id' => $device->id, 'source' => $record['source'], 'date' => $record['date']];
                $old = DB::table('activity_records')->where($key)->first();
                $stamp = CarbonImmutable::parse($record['recorded_at'])->utc();
                if ($old && $stamp->lte(CarbonImmutable::parse($old->recorded_at))) {
                    continue;
                }DB::table('activity_records')->updateOrInsert($key, ['user_id' => $r->user()->id, 'steps' => $record['steps'], 'recorded_at' => $stamp, 'created_at' => $old?->created_at ?? now(), 'updated_at' => now()]);
            }
            DB::table('connected_devices')->where('id', $device->id)->update(['last_sync_at' => now(), 'updated_at' => now()]);
            DB::table('activity_sync_logs')->insert(['user_id' => $r->user()->id, 'connected_device_id' => $device->id, 'records_count' => count($d['records']), 'created_at' => now(), 'updated_at' => now()]);
        });

        return response()->json(['synced' => count($d['records'])]);
    }

    public function history(Request $r)
    {
        $this->token($r, 'activity:read');
        $d = $r->validate(['from' => 'nullable|date_format:Y-m-d', 'to' => 'nullable|date_format:Y-m-d|after_or_equal:from']);

        return response()->json(['goal' => $r->user()->step_goal, 'days' => DB::table('activity_records')->where('user_id', $r->user()->id)->whereBetween('date', [$d['from'] ?? now()->subDays(90)->toDateString(), $d['to'] ?? now()->toDateString()])->selectRaw('date, MAX(steps) as steps')->groupBy('date')->orderBy('date')->get()]);
    }

    public function status(Request $r)
    {
        $token = $this->token($r, 'activity:read');

        return response()->json(['devices' => DB::table('connected_devices')->where('user_id', $r->user()->id)->where('token_id', $token)->get(['id', 'name', 'last_sync_at', 'revoked_at'])]);
    }

    public function revoke(Request $r, int $id)
    {
        $token = $this->token($r, 'activity:write');
        $d = DB::table('connected_devices')->where('id', $id)->where('user_id', $r->user()->id)->where('token_id', $token)->first();
        abort_unless($d, 404);
        DB::transaction(function () use ($r, $d) {
            DB::table('connected_devices')->where('id', $d->id)->update(['revoked_at' => now()]);
            $r->user()->tokens()->where('id', $d->token_id)->delete();
        });

        return response()->noContent();
    }

    public function destroy(Request $r)
    {
        $this->token($r, 'activity:write');
        DB::table('activity_records')->where('user_id', $r->user()->id)->delete();

        return response()->noContent();
    }
}
