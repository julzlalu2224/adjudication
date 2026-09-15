<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('case_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('case_id')->constrained('cases')->cascadeOnDelete();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            // category / document_type, e.g. notice, referral, response, evidence, decision...
            $table->string('category')->default('general');
            $table->string('document_type')->default('general');
            $table->enum('visibility', ['admin_only', 'client_visible', 'shared'])->default('admin_only');
            $table->string('original_filename');
            $table->string('stored_filename');
            $table->string('file_path');
            $table->string('mime_type')->nullable();
            $table->unsignedBigInteger('file_size')->default(0);
            $table->unsignedInteger('version')->default(1);
            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['case_id', 'category']);
            $table->index('visibility');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('case_documents');
    }
};
