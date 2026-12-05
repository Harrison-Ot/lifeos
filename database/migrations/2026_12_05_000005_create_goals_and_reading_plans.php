<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['spiritual_goals', 'habit_goals'] as $table) {
            Schema::create($table, function (Blueprint $t) {
                $t->id();
                $t->foreignId('user_id')->constrained()->cascadeOnDelete();
                $t->string('title');
                $t->date('due_on')->nullable();
                $t->string('status');
                $t->text('notes')->nullable();
                $t->timestamps();
                $t->index(['user_id', 'status']);
            });
        }
        Schema::create('bible_reading_plans', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->string('scripture');
            $t->date('starts_on');
            $t->date('ends_on');
            $t->string('status');
            $t->timestamps();
        });
        Schema::create('revision_targets', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('unit_id')->constrained()->restrictOnDelete();
            $t->string('title');
            $t->unsignedInteger('weekly_minutes');
            $t->date('due_on')->nullable();
            $t->timestamps();
        });
        Schema::create('learning_topics', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('learning_goal_id')->constrained()->restrictOnDelete();
            $t->string('title');
            $t->text('exercise')->nullable();
            $t->boolean('completed')->default(false);
            $t->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['learning_topics', 'revision_targets', 'bible_reading_plans', 'habit_goals', 'spiritual_goals'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
