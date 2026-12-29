<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The migrated testimonials had their WhatsApp screenshots attached in reverse
 * order. Point each one at its own screenshot, as on the original site. Rows
 * whose photo has since been changed in the admin are left alone.
 */
return new class extends Migration
{
    // start of the testimonial => [wrong photo, right photo]
    private const PHOTOS = [
        'Good morning, you have turned me' => [1, 5],
        'The oil is good ooo, Amirah' => [2, 4],
        'Thank you so much, I got a cream too' => [4, 2],
        'The scrub is done, thinking of ordering' => [5, 1],
    ];

    public function up(): void
    {
        foreach (self::PHOTOS as $text => [$wrong, $right]) {
            $this->swap($text, $wrong, $right);
        }
    }

    public function down(): void
    {
        foreach (self::PHOTOS as $text => [$wrong, $right]) {
            $this->swap($text, $right, $wrong);
        }
    }

    private function swap(string $text, int $from, int $to): void
    {
        DB::table('reviews')
            ->whereNull('product_id')
            ->where('comment', 'like', $text . '%')
            ->where('image_url', "/images/reviews/testimonial-{$from}.webp")
            ->update(['image_url' => "/images/reviews/testimonial-{$to}.webp"]);
    }
};
