<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['lectures', 'examinations', 'revision_sessions', 'calendar_events'] as $table) {
            Schema::table($table, fn (Blueprint $t) => $t->unsignedInteger('remind_before_minutes')->nullable());
        }
        Schema::table('reminders', function (Blueprint $t) {
            $t->string('related_resource')->nullable();
            $t->unsignedBigInteger('related_id')->nullable();
            $t->timestampTz('occurrence_at')->nullable();
            $t->unique(['user_id', 'related_resource', 'related_id', 'occurrence_at'], 'reminder_occurrence_unique');
        });
    }

    public function down(): void
    {
        Schema::table('reminders', fn (Blueprint $t) => $t->dropColumn(['related_resource', 'related_id', 'occurrence_at']));
        foreach (['lectures', 'examinations', 'revision_sessions', 'calendar_events'] as $table) {
            Schema::table($table, fn (Blueprint $t) => $t->dropColumn('remind_before_minutes'));
        }
    }
};
