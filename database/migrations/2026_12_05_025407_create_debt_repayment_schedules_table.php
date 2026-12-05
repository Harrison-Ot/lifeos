<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('debt_repayment_schedules', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('debt_id')->constrained()->restrictOnDelete();
            $t->string('title');
            $t->bigInteger('amount_minor');
            $t->date('due_on');
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'due_on']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('debt_repayment_schedules');
    }
};
