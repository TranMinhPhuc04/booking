<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class AfterCare extends Model
{
    use HasFactory, SoftDeletes, HasUuids;

    protected $connection = 'booking_db';
    protected $table = 'after_cares';
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';
    
    protected $fillable = [
        'name',
        'type',
        'description',
        'slug',
        'company_id',
    ];
}

