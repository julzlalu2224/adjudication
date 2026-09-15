<?php

namespace Tests\Feature;

use App\Models\AdjudicationCase;
use App\Models\CaseAdjudicationAssessment;
use Database\Seeders\DemoDataSeeder;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Proves the handful of invariants Batch 4 fixed, rather than exhaustively
 * testing every seeded fixture value.
 */
class DemoDataSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
        $this->seed(DemoDataSeeder::class);
    }

    public function test_primary_case_has_a_confirmed_ready_to_proceed_assessment_consistent_with_its_completed_pre_adjudication_stage(): void
    {
        $case = AdjudicationCase::where('case_reference', 'ADJ-2026-0001')->firstOrFail();
        $assessment = CaseAdjudicationAssessment::where('case_id', $case->id)->firstOrFail();

        $this->assertSame('ready_to_proceed', $assessment->assessment_status);
        $this->assertTrue($assessment->isConfirmed());
        $this->assertNotNull($assessment->reviewed_by_user_id);
        $this->assertNotNull($assessment->reviewed_at);

        $preAdjudication = $case->workflowItems()->where('stage_key', 'pre_adjudication')->firstOrFail();
        $this->assertSame('completed', $preAdjudication->status);
    }

    public function test_second_demo_case_remains_blocked_pending_an_unconfirmed_in_review_assessment(): void
    {
        $case = AdjudicationCase::where('client_company_id', $this->northgateCompanyId())
            ->where('title', 'Extension of time dispute — Elm Street residential conversion')
            ->firstOrFail();
        $assessment = CaseAdjudicationAssessment::where('case_id', $case->id)->firstOrFail();

        $this->assertSame('in_review', $assessment->assessment_status);
        $this->assertFalse($assessment->isConfirmed());

        $preAdjudication = $case->workflowItems()->where('stage_key', 'pre_adjudication')->firstOrFail();
        $this->assertNotSame('completed', $preAdjudication->status);
    }

    public function test_reseeding_does_not_duplicate_cases_or_assessments(): void
    {
        $casesBefore = AdjudicationCase::count();
        $assessmentsBefore = CaseAdjudicationAssessment::count();

        $this->seed(DemoDataSeeder::class);

        $this->assertSame($casesBefore, AdjudicationCase::count());
        $this->assertSame($assessmentsBefore, CaseAdjudicationAssessment::count());
    }

    private function northgateCompanyId(): int
    {
        return \App\Models\Company::where('slug', 'northgate-construction')->firstOrFail()->id;
    }
}
