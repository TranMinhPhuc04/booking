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
        Schema::create('user_vouchers', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('voucher_id');
            $table->string('customer_phone');
            $table->string('customer_id')->nullable();
            $table->string('booking_id')->nullable(); // Booking khi sử dụng voucher
            $table->timestamp('used_at')->nullable(); // Thời gian sử dụng
            $table->decimal('discount_amount', 10, 2)->default(0); // Số tiền được giảm
            $table->string('status')->default('available'); // available, used, expired
            $table->json('metadata')->nullable(); // Thông tin bổ sung
            $table->timestamps();

            // Foreign keys
            $table->foreign('voucher_id')->references('id')->on('vouchers')->onDelete('cascade');
            $table->foreign('booking_id')->references('id')->on('bookings')->onDelete('set null');

            // Indexes
            $table->index(['voucher_id', 'customer_phone']);
            $table->index(['customer_phone', 'status']);
            $table->index('used_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_vouchers');
    }
};
