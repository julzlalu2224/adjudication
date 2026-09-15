<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCasePartyRequest;
use App\Http\Requests\UpdateCasePartyRequest;
use App\Http\Resources\CasePartyResource;
use App\Models\AdjudicationCase;
use App\Models\CaseParty;
use App\Services\ActivityLogService;
use Illuminate\Http\JsonResponse;

class CasePartyController extends Controller
{
    public function __construct(private ActivityLogService $activity) {}

    public function store(StoreCasePartyRequest $request, AdjudicationCase $case): JsonResponse
    {
        // Parties are staff-managed; reuses the case update policy (staff-only).
        $this->authorize('update', $case);

        $party = $case->parties()->create($request->validated());
        $roleLabel = CaseParty::roleLabel($party->role);
        $this->activity->log('party.added', "Added party {$party->name} ({$roleLabel})", $case->id);

        return (new CasePartyResource($party))->response()->setStatusCode(201);
    }

    public function update(UpdateCasePartyRequest $request, CaseParty $party): JsonResponse
    {
        $this->authorize('update', $party->case);

        $party->update($request->validated());
        $this->activity->log('party.updated', "Updated party {$party->name}", $party->case_id);

        return (new CasePartyResource($party))->response();
    }

    public function destroy(CaseParty $party): JsonResponse
    {
        $this->authorize('update', $party->case);

        $caseId = $party->case_id;
        $name = $party->name;
        $party->delete();
        $this->activity->log('party.removed', "Removed party {$name}", $caseId);

        return response()->json(['message' => 'Party removed.']);
    }
}
