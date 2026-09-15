<?php

namespace App\Http\Controllers\Api\Portal;

use App\Http\Controllers\Controller;
use App\Http\Resources\CaseResource;
use App\Models\AdjudicationCase;
use App\Services\CaseHealthService;
use App\Services\NextActionService;
use App\Services\ResponsibilityService;
use App\Services\StageValidationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CaseController extends Controller
{
    public function __construct(
        private CaseHealthService $health,
        private NextActionService $nextActions,
        private StageValidationService $validation,
        private ResponsibilityService $responsibility,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $cases = AdjudicationCase::where('client_company_id', $request->user()->company_id)
            ->with('assignedAdmin')
            ->withCount('documents')
            ->latest('updated_at')
            ->paginate(20);

        return CaseResource::collection($cases)->response();
    }

    public function show(Request $request, AdjudicationCase $case): JsonResponse
    {
        // Authorize via policy: client may only view own company's case.
        $this->authorize('view', $case);

        $case->load([
            'assignedAdmin', 'parties', 'workflowItems',
            'activities' => fn ($q) => $q->whereIn('action', [
                'case.created', 'case.updated', 'case.status_changed',
                'case.stage_completed', 'document.uploaded',
            ])->with('user')->latest()->limit(30),
        ]);

        // Clients only see client-visible / shared documents.
        $case->setRelation('documents', $case->documents()
            ->whereIn('visibility', ['client_visible', 'shared'])
            ->with('uploader.roles')
            ->latest()
            ->get());

        $workflowState = $case->workflowItems->mapWithKeys(function ($item) use ($case) {
            $item->setRelation('case', $case);

            return [$item->id => $this->validation->state($item)];
        })->all();

        return (new CaseResource($case))->additional([
            'meta' => [
                'health' => $this->health->health($case),
                'priority' => $this->health->priority($case),
                'stats' => $this->health->stats($case),
                'next_actions' => $this->nextActions->for($case),
                'workflow_state' => $workflowState,
                'responsibility' => $this->responsibility->summary($case),
            ],
        ])->response();
    }
}
