<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('academic_years', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('semesters', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('academic_year_id')->constrained('academic_years')->restrictOnDelete();
            $t->string('name');
            $t->date('starts_on');
            $t->date('ends_on');
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('units', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('semester_id')->constrained('semesters')->restrictOnDelete();
            $t->string('name');
            $t->string('code')->nullable();
            $t->string('lecturer')->nullable();
            $t->text('description')->nullable();
            $t->string('difficulty');
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('lectures', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('unit_id')->constrained('units')->restrictOnDelete();
            $t->string('title');
            $t->dateTimeTz('starts_at');
            $t->dateTimeTz('ends_at');
            $t->string('venue')->nullable();
            $t->string('recurrence');
            $t->date('repeat_until')->nullable();
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('examinations', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('unit_id')->constrained('units')->restrictOnDelete();
            $t->string('title');
            $t->dateTimeTz('starts_at');
            $t->dateTimeTz('ends_at');
            $t->string('venue')->nullable();
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('study_topics', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('unit_id')->constrained('units')->restrictOnDelete();
            $t->string('title');
            $t->string('confidence');
            $t->boolean('completed');
            $t->boolean('past_paper');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('revision_sessions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('unit_id')->constrained('units')->restrictOnDelete();
            $t->string('title');
            $t->dateTimeTz('starts_at');
            $t->dateTimeTz('ends_at');
            $t->unsignedInteger('minutes')->nullable();
            $t->string('status');
            $t->text('notes')->nullable();
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('study_resources', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('unit_id')->constrained('units')->restrictOnDelete();
            $t->string('title');
            $t->text('url')->nullable();
            $t->text('notes')->nullable();
            $t->string('kind');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('calendar_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->dateTimeTz('starts_at');
            $t->dateTimeTz('ends_at');
            $t->string('category')->nullable();
            $t->string('recurrence');
            $t->date('repeat_until')->nullable();
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('tasks', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->text('description')->nullable();
            $t->date('due_on')->nullable();
            $t->string('priority');
            $t->string('category')->nullable();
            $t->string('recurrence');
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('routines', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->time('time');
            $t->unsignedInteger('duration_minutes');
            $t->string('days');
            $t->string('category')->nullable();
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('routine_completions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('routine_id')->constrained('routines')->restrictOnDelete();
            $t->date('date');
            $t->timestamps();
            $t->index(['user_id', 'id']);
            $t->unique(['routine_id', 'date']);
        });
        Schema::create('reminders', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->dateTimeTz('remind_at');
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('projects', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->text('description')->nullable();
            $t->text('repository')->nullable();
            $t->string('technologies')->nullable();
            $t->date('due_on')->nullable();
            $t->string('status');
            $t->text('notes')->nullable();
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('project_milestones', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('project_id')->constrained('projects')->restrictOnDelete();
            $t->string('title');
            $t->date('due_on')->nullable();
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('project_tasks', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('project_id')->constrained('projects')->restrictOnDelete();
            $t->string('title');
            $t->date('due_on')->nullable();
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('learning_goals', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->text('resource_url')->nullable();
            $t->unsignedInteger('weekly_target_minutes');
            $t->date('due_on')->nullable();
            $t->string('status');
            $t->text('notes')->nullable();
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('coding_sessions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('project_id')->nullable()->constrained('projects')->restrictOnDelete();
            $t->string('title');
            $t->date('date');
            $t->unsignedInteger('minutes');
            $t->text('notes')->nullable();
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('prayer_entries', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->date('date');
            $t->text('notes')->nullable();
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('bible_reading_entries', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->string('scripture');
            $t->date('date');
            $t->text('notes')->nullable();
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('spiritual_reflections', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->date('date');
            $t->text('body');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('wellness_entries', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->date('date');
            $t->unsignedInteger('sleep_minutes')->nullable();
            $t->string('mood')->nullable();
            $t->unsignedInteger('exercise_minutes')->nullable();
            $t->string('urge_intensity')->nullable();
            $t->text('notes')->nullable();
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('habit_triggers', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->date('date');
            $t->text('context')->nullable();
            $t->text('coping_strategy')->nullable();
            $t->boolean('helped');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('coping_strategies', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->text('description')->nullable();
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('private_journal_entries', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->date('date');
            $t->text('body');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('financial_accounts', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->string('kind');
            $t->bigInteger('opening_minor');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('financial_categories', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->string('kind');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('budgets', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('financial_category_id')->constrained('financial_categories')->restrictOnDelete();
            $t->date('month');
            $t->bigInteger('limit_minor');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
        Schema::create('savings_goals', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->bigInteger('target_minor');
            $t->date('due_on')->nullable();
            $t->string('status');
            $t->timestamps();
            $t->index(['user_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('savings_goals');
        Schema::dropIfExists('budgets');
        Schema::dropIfExists('financial_categories');
        Schema::dropIfExists('financial_accounts');
        Schema::dropIfExists('private_journal_entries');
        Schema::dropIfExists('coping_strategies');
        Schema::dropIfExists('habit_triggers');
        Schema::dropIfExists('wellness_entries');
        Schema::dropIfExists('spiritual_reflections');
        Schema::dropIfExists('bible_reading_entries');
        Schema::dropIfExists('prayer_entries');
        Schema::dropIfExists('coding_sessions');
        Schema::dropIfExists('learning_goals');
        Schema::dropIfExists('project_tasks');
        Schema::dropIfExists('project_milestones');
        Schema::dropIfExists('projects');
        Schema::dropIfExists('reminders');
        Schema::dropIfExists('routine_completions');
        Schema::dropIfExists('routines');
        Schema::dropIfExists('tasks');
        Schema::dropIfExists('calendar_events');
        Schema::dropIfExists('study_resources');
        Schema::dropIfExists('revision_sessions');
        Schema::dropIfExists('study_topics');
        Schema::dropIfExists('examinations');
        Schema::dropIfExists('lectures');
        Schema::dropIfExists('units');
        Schema::dropIfExists('semesters');
        Schema::dropIfExists('academic_years');
    }
};
