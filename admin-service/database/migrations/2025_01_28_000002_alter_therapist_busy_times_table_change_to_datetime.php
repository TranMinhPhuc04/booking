<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Migrate dữ liệu: ghép date + from_time/to_time thành datetime
        // Tạo cột tạm để chứa datetime
        DB::statement("
            ALTER TABLE therapist_busy_times 
            ADD COLUMN from_time_temp DATETIME NULL,
            ADD COLUMN to_time_temp DATETIME NULL
        ");

        DB::statement("
            UPDATE therapist_busy_times 
            SET from_time_temp = CONCAT(date, ' ', from_time),
                to_time_temp = CONCAT(date, ' ', to_time)
        ");

        Schema::table('therapist_busy_times', function (Blueprint $table) {
            // Drop cột date (MySQL sẽ tự động drop index composite khi drop cột)
            $table->dropColumn('date');
            
            // Drop cột time cũ
            $table->dropColumn(['from_time', 'to_time']);
        });

        // Đổi tên cột tạm thành tên chính thức
        DB::statement("
            ALTER TABLE therapist_busy_times 
            CHANGE COLUMN from_time_temp from_time DATETIME NOT NULL,
            CHANGE COLUMN to_time_temp to_time DATETIME NOT NULL
        ");

        Schema::table('therapist_busy_times', function (Blueprint $table) {
            // Tạo index mới cho from_time
            $table->index(['therapist_id', 'from_time']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('therapist_busy_times', function (Blueprint $table) {
            // Drop index mới
            $table->dropIndex(['therapist_id', 'from_time']);
        });

        // Tạo cột tạm để chứa date và time
        DB::statement("
            ALTER TABLE therapist_busy_times 
            ADD COLUMN date_temp DATE NULL,
            ADD COLUMN from_time_temp TIME NULL,
            ADD COLUMN to_time_temp TIME NULL
        ");

        // Migrate dữ liệu ngược lại: tách datetime thành date + time
        DB::statement("
            UPDATE therapist_busy_times 
            SET date_temp = DATE(from_time),
                from_time_temp = TIME(from_time),
                to_time_temp = TIME(to_time)
        ");

        Schema::table('therapist_busy_times', function (Blueprint $table) {
            // Drop cột datetime
            $table->dropColumn(['from_time', 'to_time']);
        });

        // Đổi tên và thêm lại cột date, time
        DB::statement("
            ALTER TABLE therapist_busy_times 
            CHANGE COLUMN date_temp date DATE NOT NULL AFTER therapist_id,
            CHANGE COLUMN from_time_temp from_time TIME NOT NULL,
            CHANGE COLUMN to_time_temp to_time TIME NOT NULL
        ");

        Schema::table('therapist_busy_times', function (Blueprint $table) {
            // Tạo lại index cũ
            $table->index(['therapist_id', 'date']);
        });
    }
};

