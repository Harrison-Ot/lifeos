<?php

namespace App\Services;

use App\Models\DomainRecord as R;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class OwnerSetup
{
    public function seed(User $user): void
    {
        DB::transaction(function () use ($user) {
            $make = function ($key, $data) use ($user) {
                $m = R::resource($key);
                $m->fill($data);
                $m->user_id = $user->id;
                $m->save();

                return $m;
            };
            if (R::resource('academic-years')->newQuery()->where('user_id', $user->id)->exists()) {
                return;
            }
            $year = $make('academic-years', ['name' => '2026/2027', 'status' => 'active']);
            $semester = $make('semesters', ['academic_year_id' => $year->id, 'name' => 'December 2026 examinations', 'starts_on' => '2026-09-01', 'ends_on' => '2026-12-31', 'status' => 'active']);
            foreach (['Human Interaction Design', 'Ethics in Computing', 'Machine Learning', 'IoT and Big Data Programming', 'Object-Oriented Systems Analysis and Design (OSAD)', 'Structures of Programming', 'Optimization Techniques'] as $name) {
                $make('units', ['semester_id' => $semester->id, 'name' => $name, 'difficulty' => '3', 'status' => 'active']);
            }
            foreach ([['Wake up', '06:00', 1], ['Prayer and Bible study', '06:00', 30], ['Exercise', '06:30', 30], ['Breakfast and preparation', '07:00', 60], ['Reflection and prayer', '21:30', 30], ['Screen-free wind-down', '22:00', 60], ['Sleep', '23:00', 420]] as [$title,$time,$duration]) {
                $make('routines', ['title' => $title, 'time' => $time, 'duration_minutes' => $duration, 'days' => 'Mon,Tue,Wed,Thu,Fri,Sat,Sun']);
            }
            foreach (['Cash' => 'cash', 'M-Pesa' => 'mpesa', 'Bank' => 'bank'] as $name => $kind) {
                $make('financial-accounts', ['name' => $name, 'kind' => $kind, 'opening_minor' => 0]);
            }
            foreach (['Food', 'Transport', 'Rent', 'School', 'Internet and airtime', 'Utilities', 'Clothing', 'Entertainment', 'Health', 'Subscriptions', 'Other expenses'] as $name) {
                $make('financial-categories', ['name' => $name, 'kind' => 'expense']);
            }
            foreach (['Software engineering', 'Freelance', 'Allowance', 'Gifts', 'Other income'] as $name) {
                $make('financial-categories', ['name' => $name, 'kind' => 'income']);
            }
        });
    }
}
