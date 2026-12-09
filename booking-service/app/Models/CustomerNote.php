<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CustomerNote extends Model
{
    protected $table = 'customer_notes';

    protected $fillable = [
        'id',
        'customer_id',
        'message',
        'image_urls',
        'created_at',
    ];

    protected $casts = [
        'image_urls' => 'array',
        'created_at' => 'datetime',
    ];

    public $incrementing = false;
    protected $keyType = 'string';
    
    // Bảng không có updated_at, tắt timestamps
    public $timestamps = false;

    /**
     * Relationship with CustomerProfile
     */
    public function customer()
    {
        return $this->belongsTo(CustomerProfile::class, 'customer_id');
    }
}

