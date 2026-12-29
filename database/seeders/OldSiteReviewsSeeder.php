<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\Review;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * Product reviews, and the store's replies, from the original WooCommerce site
 * (old.dansolam.com). The site-wide testimonials are in StorefrontContentSeeder.
 *
 * Safe to re-run: each review is matched on its old comment id, so existing
 * rows, including any edited in the admin, are left alone.
 */
class OldSiteReviewsSeeder extends Seeder
{
    public function run(): void
    {
        $rows = json_decode(file_get_contents(database_path('data/old_site_reviews.json')), true, 512, JSON_THROW_ON_ERROR);

        foreach ($rows as $row) {
            if (Review::where('source_ref', $row['source_ref'])->exists()) {
                continue;
            }

            $productId = Product::where('slug', $row['product_slug'])->value('id');
            if (!$productId) {
                $this->command?->warn("Skipped {$row['source_ref']}: no product '{$row['product_slug']}'.");
                continue;
            }

            $date = Carbon::parse($row['created_at'], 'UTC');
            $review = new Review();
            $review->timestamps = false; // keep the original review date
            $review->forceFill([
                'source_ref' => $row['source_ref'],
                'product_id' => $productId,
                'customer_name' => $row['customer_name'],
                'rating' => $row['rating'],
                'comment' => $row['comment'],
                'replies' => $row['replies'],
                'verified_purchase' => $row['verified_purchase'],
                'is_approved' => true,
                'created_at' => $date,
                'updated_at' => $date,
            ])->save();
        }
    }
}
