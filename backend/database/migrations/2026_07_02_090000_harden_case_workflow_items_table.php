<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('case_workflow_items', function (Blueprint $table) {
            $table->index('stage_key');
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::table('case_workflow_items', function (Blueprint $table) {
            $table->dropIndex(['stage_key']);
            $table->dropSoftDeletes();
        });
    }
};
