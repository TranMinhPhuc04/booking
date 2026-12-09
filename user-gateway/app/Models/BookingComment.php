<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class BookingComment extends Model
{
    use HasUuids;           // Laravel 9+ trait tự sinh UUID

    public $incrementing = false;
    protected $keyType = 'string';

   

protected $fillable = [
  'id', 'booking_id', 'author_id', 'author_type', 'commenter_name', 'comment'
];


    public function booking()
    {
        return $this->belongsTo(Booking::class, 'booking_id');
    }

    public function author()
    {
        return $this->morphTo(__FUNCTION__, 'author_type', 'author_id');
    }
}
