<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Review extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_id',
        'customer_name',
        'avatar_url',
        'rating',
        'comment',
        'image_url',
        'is_approved',
    ];

    protected $hidden = ['source_ref'];

    protected $casts = [
        'rating' => 'integer',
        'replies' => 'array',
        'verified_purchase' => 'boolean',
        'is_approved' => 'boolean',
    ];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
