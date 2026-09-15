<?php

namespace App\Http\Controllers\Api\Portal;

use App\Http\Controllers\Controller;
use App\Http\Resources\ActivityLogResource;
use App\Http\Resources\CaseDocumentResource;
use App\Http\Resources\NotificationResource;
use App\Models\ActivityLog;
use App\Models\AdjudicationCase;
use App\Models\Notification;
use App\Services\DashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(private DashboardService $dashboard) {}

    public function index(Request $request): JsonResponse
    {
        $companyId = $request->user()->company_id;
        $caseQuery = AdjudicationCase::where('client_company_id', $companyId);
        $activeCases = $this->dashboard->activeCases($caseQuery);
        $caseIds = $activeCases->pluck('id');

        // Clients see a simpler Needs Attention (no validation-blocking detail —
        // that's an internal staff concern) plus their own Action Required list.
        $needsAttention = $this->dashboard->needsAttention($activeCases, includeValidationBlocks: false);
        unset($needsAttention['blocked_by_validation']);

        return response()->json([
            'needs_attention' => $needsAttention,
            'action_required' => $this->dashboard->actionRequired($activeCases),
            'upcoming_decisions' => $this->dashboard->upcomingDecisions($activeCases),
            'recent_client_uploads' => CaseDocumentResource::collection(
                $this->dashboard->recentClientUploads($caseQuery)
            ),
            'recent_activity' => ActivityLogResource::collection(
                ActivityLog::whereIn('case_id', $caseIds)
                    ->whereIn('action', [
                        'case.created', 'case.updated', 'case.status_changed',
                        'case.stage_completed', 'document.uploaded',
                    ])
                    ->with('user')
                    ->latest()
                    ->limit(8)
                    ->get()
            ),
            'recent_notifications' => NotificationResource::collection(
                Notification::where('user_id', $request->user()->id)->latest()->limit(5)->get()
            ),
        ]);
    }
}
