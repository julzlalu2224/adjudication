<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ActivityLogResource;
use App\Http\Resources\CaseResource;
use App\Http\Resources\CaseWorkflowItemResource;
use App\Models\ActivityLog;
use App\Models\AdjudicationCase;
use App\Services\DeadlineService;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function index(DeadlineService $deadlines): JsonResponse
    {
        $stats = [
            'active_cases' => AdjudicationCase::active()->count(),
            'awaiting_response' => AdjudicationCase::where('status', 'awaiting_response')->count(),
            'decisions_due_soon' => AdjudicationCase::whereNotNull('decision_due_date')
                ->whereBetween('decision_due_date', [now()->toDateString(), now()->addDays(14)->toDateString()])
                ->count(),
            'total_cases' => AdjudicationCase::count(),
        ];

        $recentCases = AdjudicationCase::with('clientCompany', 'assignedAdmin')
            ->latest('updated_at')
            ->limit(6)
            ->get();

        $upcomingDeadlines = $deadlines->upcoming(AdjudicationCase::query(), 8);

        $recentActivity = ActivityLog::with('user')->latest()->limit(10)->get();

        return response()->json([
            'stats' => $stats,
            'recent_cases' => CaseResource::collection($recentCases),
            'upcoming_deadlines' => CaseWorkflowItemResource::collection($upcomingDeadlines),
            'recent_activity' => ActivityLogResource::collection($recentActivity),
        ]);
    }
}
