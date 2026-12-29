<?php

namespace Tests\Feature;

use App\Models\Ecommerce;
use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use Database\Seeders\OldSiteReviewsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OldSiteReviewsSeederTest extends TestCase
{
    use RefreshDatabase;

    private function createProducts(): void
    {
        $store = Ecommerce::create(['name' => 'Dansolam', 'slug' => 'dansolam', 'email' => 'hi@dansolam.test', 'currency' => 'GBP', 'is_active' => true]);
        foreach (['glowing-moisturizing-500g-fast-selling', 'whitening-cream-500g', 'ebony-cream-500g'] as $i => $slug) {
            Product::create(['ecommerce_id' => $store->id, 'name' => $slug, 'slug' => $slug, 'sku' => "S-{$i}", 'price' => 10, 'status' => 'published']);
        }
    }

    public function test_every_old_review_and_reply_is_served_on_its_product(): void
    {
        $this->createProducts();
        $this->seed(OldSiteReviewsSeeder::class);

        $glowing = $this->getJson('/api/products/glowing-moisturizing-500g-fast-selling')->assertOk()
            ->assertJsonCount(4, 'data.reviews')
            ->assertJsonPath('data.reviews.0.customer_name', 'Zainab')
            ->assertJsonPath('data.reviews.0.comment', 'Best products ever 💯')
            ->assertJsonCount(2, 'data.reviews.1.replies')
            ->json('data.reviews.0');
        $this->assertStringStartsWith('2023-08-13', $glowing['created_at']);
        $this->assertArrayNotHasKey('source_ref', $glowing);

        $this->getJson('/api/products/whitening-cream-500g')->assertJsonCount(1, 'data.reviews')->assertJsonPath('data.reviews.0.rating', 4);
        $this->getJson('/api/products/ebony-cream-500g')->assertJsonCount(2, 'data.reviews');
        $this->assertSame(7, Review::all()->sum(fn ($r) => count($r->replies)));

        $this->getJson('/api/reviews')->assertJsonCount(7, 'data.data');
        $this->getJson('/api/reviews?verified=true')->assertJsonCount(0, 'data.data');
    }

    public function test_rerunning_adds_nothing_and_keeps_admin_edits_and_replies(): void
    {
        $this->createProducts();
        $this->seed(OldSiteReviewsSeeder::class);
        Sanctum::actingAs(User::factory()->create());

        $review = Review::where('source_ref', 'old-site:17')->firstOrFail();
        $this->putJson("/api/admin/reviews/{$review->id}", [
            'product_id' => $review->product_id, 'customer_name' => 'Zainab A.', 'rating' => 5, 'comment' => $review->comment,
        ])->assertOk();

        $this->seed(OldSiteReviewsSeeder::class);

        $this->assertSame(7, Review::count());
        $this->assertSame('Zainab A.', $review->fresh()->customer_name);
        $this->assertCount(1, $review->fresh()->replies);
    }

    public function test_missing_products_are_skipped(): void
    {
        $this->seed(OldSiteReviewsSeeder::class);

        $this->assertSame(0, Review::count());
    }
}
