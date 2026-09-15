<?php

namespace App\Http\Controllers\Api\Portal;

use App\Http\Controllers\Controller;
use App\Http\Resources\CaseDocumentResource;
use App\Http\Resources\CaseResource;
use App\Http\Resources\CaseWorkflowItemResource;
use App\Models\AdjudicationCase;
use App\Models\CaseDocument;
use App\Services\DeadlineService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request, DeadlineService $deadlines): JsonResponse
    {
        $companyId = $request->user()->company_id;
        $caseQuery = AdjudicationCase::where('client_company_id', $companyId);

        $stats = [
            'active_cases' => (clone $caseQuery)->active()->count(),
            'total_cases' => (clone $caseQuery)->count(),
            'decisions_pending' => (clone $caseQuery)->where('status', 'decision_pending')->count(),
        ];

        $cases = (clone $caseQuery)->with('assignedAdmin')->latest('updated_at')->limit(6)->get();

        $upcomingDeadlines = $deadlines->upcoming(clone $caseQuery, 8);

        $recentDocuments = CaseDocument::whereIn('case_id', (clone $caseQuery)->pluck('id'))
            ->whereIn('visibility', ['client_visible', 'shared'])
            ->latest()
            ->limit(6)
            ->get();

        return response()->json([
            'stats' => $stats,
            'cases' => CaseResource::collection($cases),
            'upcoming_deadlines' => CaseWorkflowItemResource::collection($upcomingDeadlines),
            'recent_documents' => CaseDocumentResource::collection($recentDocuments),
        ]);
    }
}
