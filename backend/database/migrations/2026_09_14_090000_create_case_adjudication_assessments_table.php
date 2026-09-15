<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Pre-Adjudication intake & eligibility assessment (one row per case).
 *
 * This table captures FACTS and a STAFF-CONFIRMED ASSESSMENT BASIS for
 * whether a case appears capable of proceeding to adjudication — it never
 * stores or computes a final legal eligibility conclusion. `reviewed_by_user_id`
 * / `reviewed_at` are the human-confirmation record required before the
 * Pre-Adjudication stage can complete (see StageValidationService).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('case_adjudication_assessments', function (Blueprint $table) {
            $table->id();

            // One-to-one with the case. Cascade delete: the assessment has no
            // meaning without its case.
            $table->foreignId('case_id')->unique()->constrained('cases')->cascadeOnDelete();

            // --- Dispute classification (facts, not a legal conclusion) ---
            $table->string('dispute_classification')->nullable();
            $table->boolean('is_dwelling')->nullable();
            $table->string('occupier_notes')->nullable();
            $table->boolean('is_commercial_party')->nullable();
            $table->string('contract_type')->nullable();
            $table->text('classification_notes')->nullable();

            // --- Contract review ---
            $table->string('contract_review_status')->default('not_reviewed');
            $table->foreignId('contract_document_id')->nullable()->constrained('case_documents')->nullOnDelete();
            $table->string('contract_form')->nullable();
            $table->date('contract_date')->nullable();

            // --- Adjudication clause / dispute-resolution provisions ---
            $table->string('adjudication_clause_status')->default('not_reviewed');
            $table->string('clause_reference')->nullable();
            $table->text('clause_summary')->nullable();
            $table->boolean('dispute_resolution_provisions_reviewed')->nullable();
            $table->string('named_adjudicator')->nullable();
            $table->string('nominating_body')->nullable();
            $table->string('adjudication_rules')->nullable();
            $table->text('other_dispute_resolution_notes')->nullable();

            // --- Separate agreement to adjudicate ---
            $table->string('separate_agreement_status')->default('unknown');
            // Explicit short constraint name: the auto-generated default
            // ("case_adjudication_assessments_separate_agreement_document_id_foreign",
            // 68 chars) exceeds MySQL's 64-character identifier limit.
            $table->foreignId('separate_agreement_document_id')->nullable()
                ->constrained('case_documents', indexName: 'case_assessment_sep_agreement_doc_fk')
                ->nullOnDelete();
            $table->date('separate_agreement_date')->nullable();
            $table->text('separate_agreement_summary')->nullable();
            // Case party ids evidencing the agreement — kept as JSON since it's
            // a variable-length reference list, not a queryable attribute.
            $table->json('separate_agreement_party_ids')->nullable();

            // --- Preliminary basis & assessment outcome (staff judgement, not software-derived) ---
            $table->string('assessment_basis')->nullable();
            $table->string('assessment_status')->default('not_started');

            // Internal-only staff notes — never exposed to client users.
            $table->text('internal_notes')->nullable();

            // --- Human confirmation ---
            $table->foreignId('reviewed_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();

            $table->timestamps();

            $table->index('assessment_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('case_adjudication_assessments');
    }
};
