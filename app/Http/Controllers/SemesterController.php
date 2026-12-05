<?php

namespace App\Http\Controllers;

use App\Models\DomainRecord as R;
use App\Services\ScheduleService;
use Carbon\CarbonImmutable as C;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SemesterController extends Controller
{
    public function copy(Request $r, ScheduleService $scheduler)
    {
        $d = $r->validate(['source_id' => 'required|integer|different:target_id', 'target_id' => 'required|integer', 'copy_lectures' => 'required|boolean', 'request_key' => 'required|uuid']);
        $u = $r->user()->id;
        DB::transaction(function () use ($u, $d, $scheduler) {
            DB::table('users')->where('id', $u)->lockForUpdate()->first();
            if (DB::table('semester_copies')->where('user_id', $u)->where('request_key', $d['request_key'])->exists()) {
                return;
            }
            $source = R::resource('semesters')->newQuery()->where('user_id', $u)->findOrFail($d['source_id']);
            $target = R::resource('semesters')->newQuery()->where('user_id', $u)->findOrFail($d['target_id']);
            $shift = (int) C::parse($source->starts_on)->diffInDays(C::parse($target->starts_on), false);
            foreach (R::resource('units')->newQuery()->where('user_id', $u)->where('semester_id', $source->id)->get() as $old) {
                $new = $old->replicate();
                $new->semester_id = $target->id;
                $new->status = 'active';
                $new->save();
                foreach (R::resource('study-topics')->newQuery()->where('unit_id', $old->id)->get() as $topic) {
                    $copy = $topic->replicate();
                    $copy->unit_id = $new->id;
                    $copy->completed = false;
                    $copy->confidence = '1';
                    $copy->save();
                }
                if ($d['copy_lectures']) {
                    foreach (R::resource('lectures')->newQuery()->where('unit_id', $old->id)->where('status', 'scheduled')->get() as $lecture) {
                        $copy = $lecture->replicate();
                        $copy->unit_id = $new->id;
                        $copy->starts_at = C::parse($lecture->starts_at, 'UTC')->addDays($shift)->toDateTimeString();
                        $copy->ends_at = C::parse($lecture->ends_at, 'UTC')->addDays($shift)->toDateTimeString();
                        if ($lecture->repeat_until) {
                            $copy->repeat_until = min(C::parse($lecture->repeat_until)->addDays($shift)->toDateString(), $target->ends_on);
                        }$scheduler->assertAvailable($u, $copy->toArray(), 'lectures');
                        $copy->save();
                    }
                }
            }
            DB::table('semester_copies')->insert(['user_id' => $u, 'request_key' => $d['request_key'], 'created_at' => now(), 'updated_at' => now()]);
        });

        return back()->with('success', 'Units and topics copied. Completed history and examinations were retained in their original semester.');
    }
}
