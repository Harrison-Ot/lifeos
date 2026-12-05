<?php

namespace App\Http\Controllers;

use App\Services\FinanceService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class FinanceController extends Controller
{
    public function index(Request $r, FinanceService $service)
    {
        $range = $r->validate(['from' => 'nullable|date_format:Y-m-d', 'to' => 'nullable|date_format:Y-m-d|after_or_equal:from']);
        $from = $range['from'] ?? now()->startOfMonth()->toDateString();
        $to = $range['to'] ?? now()->endOfMonth()->toDateString();
        $u = $r->user()->id;
        $budgets = DB::table('budgets')->where('user_id', $u)->get()->map(function ($b) use ($u) {
            $end = Carbon::parse($b->month)->endOfMonth()->toDateString();
            $b->spent_minor = -(int) DB::table('financial_transactions')->where('user_id', $u)->where('financial_category_id', $b->financial_category_id)->where('kind', 'expense')->whereBetween('date', [$b->month, $end])->sum('amount_minor');

            return $b;
        });
        $debts = DB::table('debts')->where('user_id', $u)->whereNull('voided_at')->get()->map(function ($d) {
            $d->outstanding_minor = $d->principal_minor - DB::table('debt_repayments')->where('debt_id', $d->id)->whereNull('reversed_at')->sum('amount_minor');

            return $d;
        });
        $goals = DB::table('savings_goals')->where('user_id', $u)->get()->map(function ($g) {
            $g->contributed_minor = (int) DB::table('savings_contributions')->where('savings_goal_id', $g->id)->sum('amount_minor');

            return $g;
        });

        $chart = DB::table('financial_transactions')->where('user_id', $u)->whereBetween('date', [$from, $to])->selectRaw("date, SUM(CASE WHEN kind = 'income' THEN amount_minor ELSE 0 END) AS income, -SUM(CASE WHEN kind = 'expense' THEN amount_minor ELSE 0 END) AS expenses")->groupBy('date')->orderBy('date')->get()->map(fn ($row) => ['date' => $row->date, 'income' => (int) $row->income, 'expenses' => (int) $row->expenses]);

        return Inertia::render('Finance', ['chart' => $chart, 'summary' => $service->summary($u, $from, $to), 'transactions' => DB::table('financial_transactions')->where('user_id', $u)->whereBetween('date', [$from, $to])->orderByDesc('id')->paginate(30), 'categories' => DB::table('financial_categories')->where('user_id', $u)->get(), 'budgets' => $budgets, 'debts' => $debts, 'goals' => $goals, 'range' => compact('from', 'to')]);
    }

    public function store(Request $r, FinanceService $s)
    {
        $d = $r->validate(['financial_account_id' => 'required|integer', 'kind' => 'required|in:income,expense,transfer,borrowed,lent,borrowed-repayment,lent-repayment', 'amount_minor' => 'required|integer|min:1|max:9000000000000', 'date' => 'required|date_format:Y-m-d', 'financial_category_id' => 'nullable|integer', 'target_account_id' => 'required_if:kind,transfer|nullable|integer', 'debt_id' => 'required_if:kind,borrowed-repayment,lent-repayment|nullable|integer', 'due_on' => 'nullable|date_format:Y-m-d', 'payment_method' => 'nullable|string|max:100', 'description' => 'nullable|string|max:255', 'request_key' => 'required|uuid']);
        $s->post($r->user()->id, $d);

        return back()->with('success', 'Transaction recorded.');
    }

    public function reverse(Request $r, int $id, FinanceService $s)
    {
        $r->validate(['confirmation' => 'required|in:REVERSE']);
        $s->reverse($r->user()->id, $id);

        return back()->with('success', 'Reversal recorded.');
    }

    public function contribute(Request $r)
    {
        $d = $r->validate(['savings_goal_id' => 'required|integer', 'amount_minor' => 'required|integer|min:1|max:9000000000000', 'date' => 'required|date_format:Y-m-d', 'request_key' => 'required|uuid']);
        abort_unless(DB::table('savings_goals')->where('user_id', $r->user()->id)->where('id', $d['savings_goal_id'])->exists(), 422);
        DB::table('savings_contributions')->insertOrIgnore([...$d, 'user_id' => $r->user()->id, 'created_at' => now(), 'updated_at' => now()]);

        return back()->with('success', 'Savings allocation recorded. This does not move account funds.');
    }
}
