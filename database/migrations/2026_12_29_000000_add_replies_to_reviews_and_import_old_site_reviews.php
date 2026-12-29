<?php

use Database\Seeders\OldSiteReviewsSeeder;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Store replies on reviews, plus the product reviews from old.dansolam.com.
 * Reviews whose product is not in the catalogue yet are skipped; run
 * OldSiteReviewsSeeder once the products exist.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reviews', function (Blueprint $table) {
            $table->json('replies')->nullable()->after('comment');
            // null = not recorded; false = the source says it was not a verified purchase
            $table->boolean('verified_purchase')->nullable()->after('is_approved');
            $table->string('source_ref')->nullable()->unique();
        });

        (new OldSiteReviewsSeeder())->run();
    }

    public function down(): void
    {
        DB::table('reviews')->where('source_ref', 'like', 'old-site:%')->delete();

        Schema::table('reviews', function (Blueprint $table) {
            $table->dropUnique(['source_ref']);
            $table->dropColumn(['replies', 'verified_purchase', 'source_ref']);
        });
    }
};
