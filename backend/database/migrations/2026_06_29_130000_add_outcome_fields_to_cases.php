<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cases', function (Blueprint $table) {
            // Additive, nullable — captured at Decision/Closed but editable any time.
            // Real columns (not metadata) so future reporting can query them directly.
            $table->string('outcome')->nullable()->after('decision_date');
            $table->decimal('amount_awarded', 15, 2)->nullable()->after('outcome');
            $table->decimal('costs_awarded', 15, 2)->nullable()->after('amount_awarded');
            $table->string('settlement_status')->nullable()->after('costs_awarded');
            $table->text('case_summary')->nullable()->after('settlement_status');
        });
    }

    public function down(): void
    {
        Schema::table('cases', function (Blueprint $table) {
            $table->dropColumn(['outcome', 'amount_awarded', 'costs_awarded', 'settlement_status', 'case_summary']);
        });
    }
};
