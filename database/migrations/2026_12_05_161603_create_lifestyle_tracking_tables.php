<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lifestyle_days', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->date('date');
            foreach (['pushups', 'best_set', 'squats', 'plank_seconds', 'movement_minutes', 'water_ml'] as $field) {
                $t->unsignedInteger($field)->nullable();
            }$t->decimal('weight_kg', 5, 2)->nullable();
            foreach (['breakfast', 'lunch', 'dinner', 'snacks'] as $field) {
                $t->text($field)->nullable();
            }$t->timestamps();
            $t->unique(['user_id', 'date']);
        });
        Schema::create('lifestyle_preferences', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $t->unsignedInteger('pushup_target')->default(30);
            $t->unsignedInteger('pushup_baseline')->nullable();
            $t->unsignedInteger('water_target_ml')->default(2000);
            $t->unsignedInteger('weekly_movement_target')->default(150);
            $t->decimal('starting_weight_kg', 5, 2)->nullable();
            $t->string('goal')->default('strength');
            $t->json('water_times')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lifestyle_preferences');
        Schema::dropIfExists('lifestyle_days');
    }
};
