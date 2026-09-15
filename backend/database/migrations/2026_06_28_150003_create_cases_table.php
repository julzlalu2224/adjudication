<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cases', function (Blueprint $table) {
            $table->id();
            $table->string('case_reference')->unique();
            $table->foreignId('client_company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('managed_by_company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('assigned_admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();

            $table->string('title');
            $table->text('description')->nullable();
            $table->string('dispute_type')->nullable();
            $table->string('contract_reference')->nullable();
            $table->date('contract_date')->nullable();

            $table->string('claimant_name')->nullable();
            $table->string('respondent_name')->nullable();
            $table->string('adjudicator_name')->nullable();

            // High-level status of the case
            $table->enum('status', [
                'draft', 'open', 'active', 'awaiting_client', 'awaiting_response',
                'decision_pending', 'decided', 'enforcement', 'closed', 'cancelled',
            ])->default('draft');

            // Current workflow stage key (mirrors case_workflow_items.stage_key)
            $table->string('stage')->default('pre_adjudication');

            $table->date('notice_date')->nullable();
            $table->date('nomination_date')->nullable();
            $table->date('appointment_date')->nullable();
            $table->date('referral_date')->nullable();
            $table->date('response_due_date')->nullable();
            $table->date('reply_due_date')->nullable();
            $table->date('decision_due_date')->nullable();
            $table->date('decision_date')->nullable();

            $table->decimal('amount_in_dispute', 15, 2)->nullable();
            $table->string('currency', 3)->default('GBP');

            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index('status');
            $table->index('stage');
            $table->index('client_company_id');
            $table->index('assigned_admin_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cases');
    }
};
