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
        Schema::create('therapist_busy_times', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('therapist_id');
            $table->date('date');
            $table->time('from_time');
            $table->time('to_time');
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('therapist_id')
                ->references('id')
                ->on('employee_profiles')
                ->onDelete('cascade');

            $table->index(['therapist_id', 'date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('therapist_busy_times');
    }
};

