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
        Schema::table('booking_vouchers', function (Blueprint $table) {
            $table->string('customer_phone')->nullable()->after('customer_id');
            $table->index(['voucher_id', 'customer_phone']); // Index để check nhanh
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('booking_vouchers', function (Blueprint $table) {
            $table->dropIndex(['voucher_id', 'customer_phone']);
            $table->dropColumn('customer_phone');
        });
    }
};
