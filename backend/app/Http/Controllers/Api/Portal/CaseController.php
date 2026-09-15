<?php

namespace App\Http\Controllers\Api\Portal;

use App\Http\Controllers\Controller;
use App\Http\Resources\CaseResource;
use App\Models\AdjudicationCase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CaseController extends Controller
{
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
            ->with('uploader')
            ->latest()
            ->get());

        return (new CaseResource($case))->response();
    }
}
