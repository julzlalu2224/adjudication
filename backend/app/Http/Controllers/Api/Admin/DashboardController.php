<?php

namespace App\Http\Controllers\Api\Admin;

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
        $caseQuery = AdjudicationCase::query();
        $activeCases = $this->dashboard->activeCases($caseQuery);

        return response()->json([
            'needs_attention' => $this->dashboard->needsAttention($activeCases),
            'waiting_on' => $this->dashboard->waitingOn($activeCases),
            'my_work' => $this->dashboard->myWork($activeCases, $request->user()->id),
            'upcoming_decisions' => $this->dashboard->upcomingDecisions($activeCases),
            'recent_client_uploads' => CaseDocumentResource::collection(
                $this->dashboard->recentClientUploads($caseQuery)
            ),
            'recent_activity' => ActivityLogResource::collection(
                ActivityLog::with('user')->latest()->limit(8)->get()
            ),
            'recent_notifications' => NotificationResource::collection(
                Notification::where('user_id', $request->user()->id)->latest()->limit(5)->get()
            ),
        ]);
    }
}
