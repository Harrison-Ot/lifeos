<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('daily_steps', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->unsignedInteger('steps');
            $table->timestamps();
            $table->unique(['user_id','date']);
        });
        \Illuminate\Support\Facades\DB::table('activity_records')->selectRaw('user_id, date, MAX(steps) as steps')->groupBy('user_id','date')->orderBy('user_id')->orderBy('date')->chunk(500, function ($rows) {
            foreach ($rows as $row) {
                \Illuminate\Support\Facades\DB::table('daily_steps')->insert(['user_id'=>$row->user_id,'date'=>$row->date,'steps'=>$row->steps,'created_at'=>now(),'updated_at'=>now()]);
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('daily_steps');
    }
};
