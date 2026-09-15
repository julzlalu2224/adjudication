<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('branding_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->string('logo_path')->nullable();
            $table->string('primary_color')->default('#09090B');
            $table->string('secondary_color')->default('#71717A');
            $table->string('accent_color')->default('#2563EB');
            $table->text('email_footer')->nullable();
            $table->string('letterhead_path')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->unique('company_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('branding_settings');
    }
};
