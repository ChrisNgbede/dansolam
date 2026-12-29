<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Where the text sits on a full-bleed hero image, and whether it is light or dark. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('banners', function (Blueprint $table) {
            $table->string('text_position', 10)->default('left')->after('layout_mode');
            $table->string('text_tone', 10)->default('light')->after('text_position');
        });
    }

    public function down(): void
    {
        Schema::table('banners', function (Blueprint $table) {
            $table->dropColumn(['text_position', 'text_tone']);
        });
    }
};
