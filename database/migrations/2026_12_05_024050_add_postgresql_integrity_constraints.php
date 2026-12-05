<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private array $checks = [
        'financial_transactions' => ['ledger_nonzero' => 'amount_minor <> 0', 'ledger_kind' => "kind IN ('income','expense','transfer','borrowed','lent','borrowed-repayment','lent-repayment')"],
        'budgets' => ['positive_budget' => 'limit_minor > 0'],
        'savings_goals' => ['positive_savings_target' => 'target_minor > 0'],
        'debts' => ['positive_debt' => 'principal_minor > 0'],
        'debt_repayments' => ['positive_repayment' => 'amount_minor > 0'],
        'activity_records' => ['valid_step_count' => 'steps BETWEEN 0 AND 200000'],
        'units' => ['valid_difficulty' => "difficulty IN ('1','2','3','4','5')"],
        'lectures' => ['lecture_interval' => 'ends_at > starts_at'],
        'examinations' => ['exam_interval' => 'ends_at > starts_at'],
        'revision_sessions' => ['revision_interval' => 'ends_at > starts_at'],
        'calendar_events' => ['event_interval' => 'ends_at > starts_at'],
    ];

    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }foreach ($this->checks as $table => $checks) {
            foreach ($checks as $name => $condition) {
                DB::statement("ALTER TABLE {$table} ADD CONSTRAINT {$name} CHECK ({$condition})");
            }
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }foreach ($this->checks as $table => $checks) {
            foreach ($checks as $name => $condition) {
                DB::statement("ALTER TABLE {$table} DROP CONSTRAINT {$name}");
            }
        }
    }
};
