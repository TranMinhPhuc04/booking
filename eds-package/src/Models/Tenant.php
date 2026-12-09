<?php

namespace Eds\EdsPackage\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Spatie\Multitenancy\Contracts\IsTenant;
use Spatie\Multitenancy\Models\Concerns\ImplementsTenant;
use Spatie\Multitenancy\Models\Concerns\UsesLandlordConnection;

class Tenant extends Model implements IsTenant
{
    use UsesLandlordConnection;
    use ImplementsTenant;
    use HasFactory;
    protected $fillable = [
        'name',
        'address',
        'logo',
        'phone_number',
        'email',
        'website',
        'domain',
        'stripekey',
        'toc',
        'privateKeyStripe',
        'pac',
	'status',
	'description',
	'fb_page',
'deposit',
'stripe_card_fee',
'stripe_afterpay_fee',
        'endpoind_admin',
        'endpoind_user',
        'image_qr',
        'qr_payment',
        'bank_info',
        'currency',
        'company_id',
    ];
    protected $casts = [
        'id' => 'string',
        'logo' => 'string',
        'endpoind_admin' => 'string',
        'endpoind_user' => 'string'
    ];
}
