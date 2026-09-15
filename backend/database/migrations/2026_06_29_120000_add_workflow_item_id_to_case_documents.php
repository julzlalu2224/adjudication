<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('case_documents', function (Blueprint $table) {
            // Optional link to the workflow stage a document belongs to.
            // Nullable so existing/unlinked documents keep working (category fallback).
            $table->foreignId('workflow_item_id')
                ->nullable()
                ->after('case_id')
                ->constrained('case_workflow_items')
                ->nullOnDelete();

            $table->index('workflow_item_id');
        });
    }

    public function down(): void
    {
        Schema::table('case_documents', function (Blueprint $table) {
            $table->dropConstrainedForeignId('workflow_item_id');
        });
    }
};
