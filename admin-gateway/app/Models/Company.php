<?php
// app/Models/Company.php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Company extends Model
{
    use SoftDeletes;

    public $incrementing = false;
    protected $keyType = 'string';
    protected $fillable = ['id', 'name', 'address', 'email', 'phone_number'];

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($m) {
            if (empty($m->id)) {
                $m->id = (string) Str::uuid();
            }
        });
    }


    public function consentForms()
    {
        return $this->hasMany(ConsentForm::class, 'company_id');
    }
    // Nếu cần lấy luôn các question qua consentForms:
    public function questions()
    {
        return $this->hasManyThrough(
            Question::class,
            ConsentForm::class,
            'company_id',      // FK trên consent_forms
            'consent_form_id', // FK trên questions
            'id',              // PK companies
            'id'               // PK consent_forms
        );
    }

    public function tenants()
    {
        return $this->belongsToMany(Tenant::class, 'company_tenant', 'company_id', 'tenant_id')
            ->withTimestamps();
    }
}
