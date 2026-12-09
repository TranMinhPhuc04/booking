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
        // Recreate on booking_db connection if missing
        if (!Schema::connection('booking_db')->hasTable('user_vouchers')) {
            Schema::connection('booking_db')->create('user_vouchers', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->string('voucher_id');
                $table->string('customer_phone');
                $table->string('customer_id')->nullable();
                $table->string('booking_id')->nullable();
                $table->timestamp('used_at')->nullable();
                $table->decimal('discount_amount', 10, 2)->default(0);
                $table->string('status')->default('available');
                $table->json('metadata')->nullable();
                $table->timestamps();
                $table->softDeletes();

                $table->index(['voucher_id', 'customer_phone']);
                $table->index(['customer_phone', 'status']);
                $table->index('used_at');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::connection('booking_db')->hasTable('user_vouchers')) {
            Schema::connection('booking_db')->drop('user_vouchers');
        }
    }
};
