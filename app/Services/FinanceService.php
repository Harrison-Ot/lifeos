<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class FinanceService
{
    public function post(int $user, array $d): void
    {
        DB::transaction(function () use ($user, $d) {
            DB::table('users')->where('id', $user)->lockForUpdate()->first();
            if (DB::table('financial_transactions')->where('user_id', $user)->where('batch_key', $d['request_key'])->exists()) {
                return;
            }
            $account = DB::table('financial_accounts')->where('user_id', $user)->where('id', $d['financial_account_id'])->first();
            abort_unless($account, 422);
            $kind = $d['kind'];
            $amount = (int) $d['amount_minor'];
            if ($amount <= 0) {
                throw ValidationException::withMessages(['amount_minor' => 'Enter a positive amount.']);
            }
            $cat = $d['financial_category_id'] ?? null;
            if ($cat) {
                abort_unless(DB::table('financial_categories')->where('id', $cat)->where('user_id', $user)->where('kind', $kind)->exists(), 422);
            }
            $base = ['user_id' => $user, 'date' => $d['date'], 'batch_key' => $d['request_key'], 'payment_method' => $d['payment_method'] ?? null, 'description' => $d['description'] ?? null, 'created_at' => now(), 'updated_at' => now()];
            $sign = in_array($kind, ['expense', 'transfer', 'lent', 'borrowed-repayment']) ? -1 : 1;
            $id = DB::table('financial_transactions')->insertGetId([...$base, 'financial_account_id' => $account->id, 'financial_category_id' => $cat, 'kind' => $kind, 'amount_minor' => $sign * $amount]);
            if ($kind === 'transfer') {
                $target = DB::table('financial_accounts')->where('user_id', $user)->where('id', $d['target_account_id'])->where('id', '!=', $account->id)->first();
                abort_unless($target, 422, 'Choose a different account you own.');
                DB::table('financial_transactions')->insert([...$base, 'financial_account_id' => $target->id, 'kind' => 'transfer', 'amount_minor' => $amount]);
            }
            if (in_array($kind, ['borrowed', 'lent'])) {
                DB::table('debts')->insert(['user_id' => $user, 'financial_account_id' => $account->id, 'name' => $d['description'] ?? 'Debt', 'kind' => $kind, 'principal_minor' => $amount, 'due_on' => $d['due_on'] ?? null, 'request_key' => $d['request_key'], 'created_at' => now(), 'updated_at' => now()]);
            }
            if (in_array($kind, ['borrowed-repayment', 'lent-repayment'])) {
                $debt = DB::table('debts')->where('user_id', $user)->where('id', $d['debt_id'] ?? 0)->lockForUpdate()->first();
                abort_unless($debt && ! $debt->voided_at && $kind === $debt->kind.'-repayment', 422);
                $paid = DB::table('debt_repayments')->where('debt_id', $debt->id)->whereNull('reversed_at')->sum('amount_minor');
                if ($paid + $amount > $debt->principal_minor) {
                    throw ValidationException::withMessages(['amount_minor' => 'Repayment exceeds the outstanding balance.']);
                }
                DB::table('debt_repayments')->insert(['user_id' => $user, 'debt_id' => $debt->id, 'financial_transaction_id' => $id, 'amount_minor' => $amount, 'date' => $d['date'], 'created_at' => now(), 'updated_at' => now()]);
            }
        });
    }

    public function reverse(int $user, int $id): void
    {
        DB::transaction(function () use ($user, $id) {
            DB::table('users')->where('id', $user)->lockForUpdate()->first();
            $tx = DB::table('financial_transactions')->where('user_id', $user)->where('id', $id)->first();
            abort_unless($tx, 404);
            abort_if($tx->reversal_of !== null, 422, 'A reversal cannot be reversed.');
            if (in_array($tx->kind, ['borrowed', 'lent'])) {
                $debt = DB::table('debts')->where('user_id', $user)->where('request_key', $tx->batch_key)->first();
                $paid = DB::table('debt_repayments')->where('debt_id', $debt->id)->whereNull('reversed_at')->sum('amount_minor');
                if ($paid > 0) {
                    throw ValidationException::withMessages(['reversal' => 'Reverse the repayments before reversing the original debt.']);
                }DB::table('debts')->where('id', $debt->id)->update(['voided_at' => now()]);
            }
            if (in_array($tx->kind, ['borrowed-repayment', 'lent-repayment'])) {
                DB::table('debt_repayments')->where('financial_transaction_id', $tx->id)->where('user_id', $user)->update(['reversed_at' => now()]);
            }
            $batch = DB::table('financial_transactions')->where('user_id', $user)->where('batch_key', $tx->batch_key)->get();
            $key = (string) Str::uuid();
            foreach ($batch as $row) {
                if (DB::table('financial_transactions')->where('reversal_of', $row->id)->exists()) {
                    continue;
                }DB::table('financial_transactions')->insert(['user_id' => $user, 'financial_account_id' => $row->financial_account_id, 'financial_category_id' => $row->financial_category_id, 'kind' => $row->kind, 'amount_minor' => -$row->amount_minor, 'date' => now()->timezone('Africa/Nairobi')->toDateString(), 'description' => 'Reversal of #'.$row->id, 'batch_key' => $key, 'reversal_of' => $row->id, 'created_at' => now(), 'updated_at' => now()]);
            }
        });
    }

    public function summary(int $user, string $from, string $to): array
    {
        $tx = DB::table('financial_transactions')->where('user_id', $user)->whereBetween('date', [$from, $to]);
        $income = (int) (clone $tx)->where('kind', 'income')->sum('amount_minor');
        $expense = -(int) (clone $tx)->where('kind', 'expense')->sum('amount_minor');
        $accounts = DB::table('financial_accounts')->where('user_id', $user)->get()->map(function ($a) use ($user) {
            $a->balance_minor = (int) $a->opening_minor + (int) DB::table('financial_transactions')->where('user_id', $user)->where('financial_account_id', $a->id)->sum('amount_minor');

            return $a;
        });

        return ['income_minor' => $income, 'expense_minor' => $expense, 'net_minor' => $income - $expense, 'accounts' => $accounts];
    }
}
