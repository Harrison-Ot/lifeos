<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('debts', fn (Blueprint $t) => $t->timestampTz('voided_at')->nullable());
        Schema::table('debt_repayments', fn (Blueprint $t) => $t->timestampTz('reversed_at')->nullable());
        Schema::table('users', function (Blueprint $t) {
            $t->string('date_format')->default('medium');
            $t->string('time_format')->default('24');
            $t->string('study_start')->default('08:00');
            $t->string('study_end')->default('20:00');
        });
        Schema::create('semester_copies', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->uuid('request_key');
            $t->timestamps();
            $t->unique(['user_id', 'request_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('semester_copies');
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['date_format', 'time_format', 'study_start', 'study_end']));
        Schema::table('debt_repayments', fn (Blueprint $t) => $t->dropColumn('reversed_at'));
        Schema::table('debts', fn (Blueprint $t) => $t->dropColumn('voided_at'));
    }
};
