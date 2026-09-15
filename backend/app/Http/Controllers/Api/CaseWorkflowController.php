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
use App\Services\StageValidationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CaseWorkflowController extends Controller
{
    public function __construct(
        private CaseWorkflowService $workflow,
        private ActivityLogService $activity,
        private StageValidationService $validation,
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
        $movingToCompleted = ($data['status'] ?? null) === 'completed' && $item->status !== 'completed';

        if ($movingToCompleted) {
            $canComplete = $this->validation->canComplete($item);
            $force = $request->boolean('force');

            // Gate completion unless requirements met, or staff force-override with a reason.
            if (! $canComplete && ! $force) {
                return response()->json([
                    'message' => 'This stage cannot be completed yet.',
                    'blocked_reasons' => $this->validation->blockedReasons($item),
                ], 422);
            }

            if (! $canComplete && $force) {
                $reason = trim((string) $request->input('override_reason'));
                if ($reason === '') {
                    return response()->json([
                        'message' => 'An override reason is required to force-complete this stage.',
                    ], 422);
                }
                $this->activity->log(
                    'stage.override_completed',
                    "Force-completed \"{$item->title}\" (override): {$reason}",
                    $item->case_id,
                    null,
                    ['blocked_reasons' => $this->validation->blockedReasons($item)],
                );
            }

            // Apply any other field changes (notes, deadline…) without re-setting status,
            // then complete via the service so the case advances + notification fires.
            unset($data['status']);
            if (! empty($data)) {
                $item->update($data);
            }
            $this->workflow->completeItem($item, $request->user()->id);
            $this->activity->log('case.stage_completed', "Completed stage {$item->title}", $item->case_id);
        } else {
            // Ordinary workflow edit (notes, deadline, responsible party, status change
            // other than →completed) — unchanged behaviour.
            $item->update($data);
            $this->activity->log('workflow.item_updated', "Updated stage {$item->title}", $item->case_id);
        }

        return $this->itemWithState($item->fresh());
    }

    /**
     * Toggle checklist items for a stage (manual source). Staff only.
     */
    public function checklist(Request $request, CaseWorkflowItem $item): JsonResponse
    {
        $this->authorize('update', $item->case);

        $validated = $request->validate([
            'checklist' => ['required', 'array'],
            'checklist.*' => ['boolean'],
        ]);

        $this->validation->applyChecklist($item, $validated['checklist'], 'manual');
        $this->activity->log('workflow.checklist_updated', "Updated checklist for {$item->title}", $item->case_id);

        return $this->itemWithState($item->fresh());
    }

    private function itemWithState(CaseWorkflowItem $item): JsonResponse
    {
        $item->load('case.documents');

        return (new CaseWorkflowItemResource($item))
            ->additional(['meta' => ['state' => $this->validation->state($item)]])
            ->response();
    }
}
