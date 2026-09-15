<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ActivityLogResource;
use App\Models\ActivityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Read-only, staff-only, cross-case operational history — the ActivityLog
 * records already written by ActivityLogService, simply made visible outside
 * individual case detail pages. Not analytics, not an audit export, not a
 * log-management surface: a chronological list with pagination only.
 *
 * Authorization is via the same `role:super_admin|admin` route-group every
 * other /admin/* endpoint already uses (see routes/api.php) — no new
 * permission concept.
 */
class ActivityController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $activity = ActivityLog::with(['user', 'case'])
            // Tie-broken by id so same-second rows still order deterministically.
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate((int) $request->input('per_page', 20));

        return response()->json([
            'data' => ActivityLogResource::collection($activity->items()),
            'meta' => [
                'current_page' => $activity->currentPage(),
                'last_page' => $activity->lastPage(),
                'total' => $activity->total(),
            ],
        ]);
    }
}
