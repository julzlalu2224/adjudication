<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCaseRequest;
use App\Http\Requests\UpdateCaseRequest;
use App\Http\Resources\CaseResource;
use App\Models\AdjudicationCase;
use App\Models\Company;
use App\Services\ActivityLogService;
use App\Services\CaseHealthService;
use App\Services\CaseReferenceService;
use App\Services\CaseWorkflowService;
use App\Services\NextActionService;
use App\Services\ResponsibilityService;
use App\Services\StageValidationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CaseController extends Controller
{
    public function __construct(
        private ActivityLogService $activity,
        private CaseReferenceService $references,
        private CaseWorkflowService $workflow,
        private CaseHealthService $health,
        private NextActionService $nextActions,
        private StageValidationService $validation,
        private ResponsibilityService $responsibility,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', AdjudicationCase::class);

        $cases = AdjudicationCase::with('clientCompany', 'assignedAdmin')
            ->withCount('documents')
            ->when($request->status, fn ($q, $s) => $q->where('status', $s))
            ->when($request->client_company_id, fn ($q, $id) => $q->where('client_company_id', $id))
            ->when($request->search, fn ($q, $s) => $q->where(fn ($w) => $w
                ->where('title', 'like', "%{$s}%")
                ->orWhere('case_reference', 'like', "%{$s}%")))
            ->latest('updated_at')
            ->paginate(20);

        return CaseResource::collection($cases)->response();
    }

    public function store(StoreCaseRequest $request): JsonResponse
    {
        $this->authorize('create', AdjudicationCase::class);

        $serviceProvider = Company::serviceProviders()->firstOrFail();

        $data = $request->validated();
        $data['case_reference'] = $this->references->generate();
        $data['managed_by_company_id'] = $serviceProvider->id;
        $data['created_by'] = $request->user()->id;
        $data['status'] = $data['status'] ?? 'open';

        $case = AdjudicationCase::create($data);
        $this->workflow->seedDefaultWorkflow($case);

        $this->activity->log('case.created', "Created case {$case->case_reference}", $case->id);

        return (new CaseResource($case->load('clientCompany', 'assignedAdmin', 'workflowItems')))
            ->response()->setStatusCode(201);
    }

    public function show(AdjudicationCase $case): JsonResponse
    {
        $this->authorize('view', $case);

        $case->load([
            'clientCompany', 'assignedAdmin', 'parties', 'workflowItems',
            'documents.uploader.roles', 'activities.user',
        ]);

        return (new CaseResource($case))->additional([
            'meta' => [
                'health' => $this->health->health($case),
                'priority' => $this->health->priority($case),
                'stats' => $this->health->stats($case),
                'next_actions' => $this->nextActions->for($case),
                'workflow_state' => $this->workflowState($case),
                'responsibility' => $this->responsibility->summary($case),
            ],
        ])->response();
    }

    /**
     * Per-stage operational state keyed by workflow item id. Documents are
     * already loaded on $case, so we reuse them (no N+1) by binding the case
     * relation onto each item before validating.
     *
     * @return array<int, mixed>
     */
    private function workflowState(AdjudicationCase $case): array
    {
        return $case->workflowItems->mapWithKeys(function ($item) use ($case) {
            $item->setRelation('case', $case);

            return [$item->id => $this->validation->state($item)];
        })->all();
    }

    public function update(UpdateCaseRequest $request, AdjudicationCase $case): JsonResponse
    {
        $this->authorize('update', $case);

        $old = $case->only(array_keys($request->validated()));
        $case->update($request->validated());

        $this->activity->log(
            'case.updated',
            "Updated case {$case->case_reference}",
            $case->id,
            $old,
            $case->only(array_keys($request->validated())),
        );

        return (new CaseResource($case->load('clientCompany', 'assignedAdmin')))->response();
    }

    public function destroy(AdjudicationCase $case): JsonResponse
    {
        $this->authorize('delete', $case);

        $case->delete();
        $this->activity->log('case.deleted', "Deleted case {$case->case_reference}", $case->id);

        return response()->json(['message' => 'Case deleted.']);
    }
}
