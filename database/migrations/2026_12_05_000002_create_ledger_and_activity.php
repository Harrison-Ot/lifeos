<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->string('timezone')->default('Africa/Nairobi');
            $t->unsignedInteger('step_goal')->default(8000);
            $t->string('quiet_start')->default('22:00');
            $t->string('quiet_end')->default('06:00');
        });
        Schema::create('financial_transactions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('financial_account_id')->constrained()->restrictOnDelete();
            $t->foreignId('financial_category_id')->nullable()->constrained()->restrictOnDelete();
            $t->string('kind');
            $t->bigInteger('amount_minor');
            $t->date('date');
            $t->string('payment_method')->nullable();
            $t->string('description')->nullable();
            $t->uuid('batch_key');
            $t->foreignId('reversal_of')->nullable()->constrained('financial_transactions')->restrictOnDelete();
            $t->timestamps();
            $t->index(['user_id', 'date']);
            $t->unique(['user_id', 'batch_key', 'financial_account_id']);
            $t->unique('reversal_of');
        });
        Schema::create('debts', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('financial_account_id')->constrained()->restrictOnDelete();
            $t->string('name');
            $t->string('kind');
            $t->bigInteger('principal_minor');
            $t->date('due_on')->nullable();
            $t->uuid('request_key')->unique();
            $t->timestamps();
        });
        Schema::create('debt_repayments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('debt_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('financial_transaction_id')->constrained()->restrictOnDelete();
            $t->bigInteger('amount_minor');
            $t->date('date');
            $t->timestamps();
        });
        Schema::create('savings_contributions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('savings_goal_id')->constrained()->cascadeOnDelete();
            $t->bigInteger('amount_minor');
            $t->date('date');
            $t->uuid('request_key')->unique();
            $t->timestamps();
        });
        Schema::create('connected_devices', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->uuid('device_key');
            $t->unsignedBigInteger('token_id');
            $t->timestampTz('last_sync_at')->nullable();
            $t->timestampTz('revoked_at')->nullable();
            $t->timestamps();
            $t->unique(['user_id', 'device_key']);
        });
        Schema::create('activity_records', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('connected_device_id')->constrained()->cascadeOnDelete();
            $t->string('source');
            $t->date('date');
            $t->unsignedInteger('steps');
            $t->timestampTz('recorded_at');
            $t->timestamps();
            $t->unique(['connected_device_id', 'source', 'date']);
            $t->index(['user_id', 'date']);
        });
        Schema::create('activity_sync_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('connected_device_id')->constrained()->cascadeOnDelete();
            $t->unsignedInteger('records_count');
            $t->timestamps();
        });
        Schema::create('notifications', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('type');
            $t->morphs('notifiable');
            $t->text('data');
            $t->timestamp('read_at')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['notifications', 'activity_sync_logs', 'activity_records', 'connected_devices', 'savings_contributions', 'debt_repayments', 'debts', 'financial_transactions'] as $t) {
            Schema::dropIfExists($t);
        }Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['timezone', 'step_goal', 'quiet_start', 'quiet_end']));
    }
};
