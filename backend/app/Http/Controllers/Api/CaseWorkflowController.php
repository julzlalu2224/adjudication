<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreWorkflowItemRequest;
use App\Http\Requests\UpdateWorkflowItemRequest;
use App\Http\Resources\CaseWorkflowItemResource;
use App\Models\AdjudicationCase;
use App\Models\CaseWorkflowItem;
use App\Services\ActivityLogService;
use App\Services\CaseWorkflowService;
use Illuminate\Http\JsonResponse;

class CaseWorkflowController extends Controller
{
    public function __construct(
        private CaseWorkflowService $workflow,
        private ActivityLogService $activity,
    ) {}

    public function index(AdjudicationCase $case): JsonResponse
    {
        $this->authorize('view', $case);

        return CaseWorkflowItemResource::collection($case->workflowItems)->response();
    }

    public function store(StoreWorkflowItemRequest $request, AdjudicationCase $case): JsonResponse
    {
        $this->authorize('update', $case);

        $data = $request->validated();
        $data['sort_order'] = $data['sort_order'] ?? ($case->workflowItems()->max('sort_order') + 1);

        $item = $case->workflowItems()->create($data);
        $this->activity->log('workflow.item_added', "Added stage {$item->title}", $case->id);

        return (new CaseWorkflowItemResource($item))->response()->setStatusCode(201);
    }

    public function update(UpdateWorkflowItemRequest $request, CaseWorkflowItem $item): JsonResponse
    {
        $this->authorize('update', $item->case);

        $data = $request->validated();

        // Use the workflow service so completing a stage advances the case.
        if (($data['status'] ?? null) === 'completed' && $item->status !== 'completed') {
            $this->workflow->completeItem($item, $request->user()->id);
            unset($data['status']);
            $item->update($data);
            $this->activity->log('case.stage_completed', "Completed stage {$item->title}", $item->case_id);
        } else {
            $item->update($data);
            $this->activity->log('workflow.item_updated', "Updated stage {$item->title}", $item->case_id);
        }

        return (new CaseWorkflowItemResource($item->fresh()))->response();
    }
}
