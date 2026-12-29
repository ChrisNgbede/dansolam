<?php

namespace Tests\Feature;

use App\Models\Banner;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class HeroTextPlacementTest extends TestCase
{
    use RefreshDatabase;

    private array $slide = ['title' => 'Glow', 'image_url' => '/images/hero/a.webp', 'layout_mode' => 'full', 'is_active' => true, 'sort_order' => 0];

    public function test_text_side_and_colour_are_saved_and_served(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $id = $this->postJson('/api/admin/hero-banners', $this->slide)->assertCreated()->json('data.id');
        $this->assertSame(['left', 'light'], [Banner::find($id)->text_position, Banner::find($id)->text_tone]);

        $this->putJson("/api/admin/hero-banners/{$id}", $this->slide + ['text_position' => 'right', 'text_tone' => 'dark'])->assertOk();
        $this->getJson('/api/banners')->assertJsonPath('data.0.text_position', 'right')->assertJsonPath('data.0.text_tone', 'dark');
    }

    public function test_unknown_values_are_rejected(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/admin/hero-banners', $this->slide + ['text_position' => 'top', 'text_tone' => 'red'])
            ->assertStatus(422)->assertJsonValidationErrors(['text_position', 'text_tone']);
    }
}
