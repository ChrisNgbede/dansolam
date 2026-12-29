<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Ecommerce;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryListTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_category_without_products_does_not_break_the_list(): void
    {
        $store = Ecommerce::first() ?? Ecommerce::create(['name' => 'Dansolam', 'slug' => 'dansolam', 'email' => 'hi@dansolam.test', 'currency' => 'GBP', 'is_active' => true]);
        $product = Product::create(['ecommerce_id' => $store->id, 'name' => 'Cream', 'slug' => 'cream', 'sku' => 'C-1', 'price' => 10, 'status' => 'published']);
        ProductImage::create(['product_id' => $product->id, 'image_url' => '/storage/products/a.webp', 'sort_order' => 0]);
        Category::create(['name' => 'Creams', 'slug' => 'creams', 'is_visible' => true])->products()->attach($product);
        Category::create(['name' => 'Empty', 'slug' => 'empty', 'is_visible' => true]);

        $this->getJson('/api/categories')->assertOk()
            ->assertJsonPath('data.0.product_image', '/storage/products/a.webp')
            ->assertJsonPath('data.1.product_image', null);
    }
}
