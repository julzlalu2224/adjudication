<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('case_documents', function (Blueprint $table) {
            // Future-ready for a review workflow (pending_review/accepted/rejected)
            // without building that workflow yet. Real column for filtering/reporting.
            $table->string('upload_status')->default('uploaded')->after('version');
        });
    }

    public function down(): void
    {
        Schema::table('case_documents', function (Blueprint $table) {
            $table->dropColumn('upload_status');
        });
    }
};
