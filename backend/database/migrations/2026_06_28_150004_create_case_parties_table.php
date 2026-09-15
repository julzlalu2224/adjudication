<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('case_parties', function (Blueprint $table) {
            $table->id();
            $table->foreignId('case_id')->constrained('cases')->cascadeOnDelete();
            // role within the case: claimant, respondent, adjudicator, representative, expert_witness, other
            $table->string('role')->default('other');
            $table->string('name');
            $table->string('organisation')->nullable();
            $table->string('email')->nullable();
            $table->string('phone')->nullable();
            $table->text('address')->nullable();
            $table->text('notes')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['case_id', 'role']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('case_parties');
    }
};
