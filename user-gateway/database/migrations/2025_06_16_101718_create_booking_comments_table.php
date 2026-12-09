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
       Schema::create('booking_comments', function (Blueprint $table) {
    $table->uuid('id')->primary();
    // chỉ index, không addForeignKey()
    $table->uuid('booking_id')->index();
    // bạn muốn lưu ai comment thì lưu vào 1 cột, không FK
    $table->uuid('author_id')->nullable()->index();
    // nếu author có nhiều loại (Admin, Employee, Customer…) thì thêm author_type
    $table->string('author_type')->nullable();
    $table->text('comment');
    $table->string('commenter_name')->nullable();
    $table->timestamps();
});

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('booking_comments');
    }
};
