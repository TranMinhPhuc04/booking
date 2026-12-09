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
        Schema::create('coupons', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('coupon_code')->unique();
            $table->uuid('booking_id');
            $table->string('customer_phone');
            $table->string('customer_email')->nullable();
            $table->string('customer_name');
            $table->decimal('amount', 10, 2);
            $table->text('reason')->nullable();
            $table->enum('status', ['active', 'used', 'expired', 'cancelled'])->default('active');
            $table->timestamp('expired_at');
            $table->timestamp('used_at')->nullable();
            $table->uuid('applied_booking_id')->nullable();
            $table->uuid('tenant_id')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('booking_id')->references('id')->on('bookings')->onDelete('cascade');
            $table->foreign('applied_booking_id')->references('id')->on('bookings')->onDelete('set null');
            $table->index(['customer_phone', 'status']);
            $table->index(['coupon_code', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('coupons');
    }
};
