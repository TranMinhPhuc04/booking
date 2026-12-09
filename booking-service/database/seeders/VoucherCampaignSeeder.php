<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\VoucherCampaign;
use Illuminate\Support\Str;

class VoucherCampaignSeeder extends Seeder
{
    public function run()
    {
        // Lấy tenant ID của Soma
        $somaId = \Eds\EdsPackage\Models\Tenant::where('name', 'soma')->first()?->id;
        if (!$somaId) {
            $this->command->error('Soma tenant not found!');
            return;
        }

        // Lấy location IDs của Soma
        $locations = \App\Models\Location::where('tenant_id', $somaId)->get();
        $parramattaId = $locations->where('name', 'Westfield Parramatta')->first()?->id;
        $liverpoolId = $locations->where('name', 'Westfield Liverpool')->first()?->id;
        $mirandaId = $locations->where('name', 'Westfield Miranda')->first()?->id;

        if (!$parramattaId || !$liverpoolId || !$mirandaId) {
            $this->command->error('Some Soma locations not found!');
            return;
        }

        // Campaign cho Parramatta (11/8 - 31/8)
        VoucherCampaign::create([
            'id' => Str::uuid(),
            'campaign_name' => 'Soma Parramatta Grand Opening',
            'from_date' => '2025-08-11 00:00:00',
            'to_date' => '2025-08-31 23:59:59',
            'tenant_id' => [$somaId],
            'location_id' => [$parramattaId],
            'voucher_value' => [
                "1" => 50.00, // $50 OFF for treatment service
                "0" => 30.00, // $30 OFF for touch-up service
            ],
            'is_active' => true
        ]);

        // Campaign cho Liverpool & Miranda (11/9 - 15/9)
        VoucherCampaign::create([
            'id' => Str::uuid(),
            'campaign_name' => 'Soma Liverpool & Miranda Grand Opening',
            'from_date' => '2025-09-11 00:00:00',
            'to_date' => '2025-09-15 23:59:59',
            'tenant_id' => [$somaId],
            'location_id' => [$liverpoolId, $mirandaId],
            'voucher_value' => [
                "1" => 50.00, // $50 OFF for treatment service
                "0" => 30.00, // $30 OFF for touch-up service
            ],
            'is_active' => true
        ]);

        $this->command->info('Voucher campaigns seeded successfully!');
    }
}