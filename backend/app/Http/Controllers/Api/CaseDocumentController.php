<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreDocumentRequest;
use App\Http\Resources\CaseDocumentResource;
use App\Models\AdjudicationCase;
use App\Models\CaseDocument;
use App\Services\ActivityLogService;
use App\Services\FileStorageService;
use App\Services\NotificationService;
use App\Services\StageDefinitionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CaseDocumentController extends Controller
{
    public function __construct(
        private FileStorageService $files,
        private ActivityLogService $activity,
        private NotificationService $notifications,
    ) {}

    public function index(Request $request, AdjudicationCase $case): JsonResponse
    {
        $this->authorize('view', $case);

        $query = $case->documents()->with('uploader.roles')->latest();

        // Clients are restricted to visible documents only.
        if (! $request->user()->isStaff()) {
            $query->whereIn('visibility', ['client_visible', 'shared']);
        }

        return CaseDocumentResource::collection($query->get())->response();
    }

    public function store(StoreDocumentRequest $request, AdjudicationCase $case): JsonResponse
    {
        $this->authorize('view', $case);

        $user = $request->user();
        $category = $request->input('category', 'general');
        $visibility = $request->input('visibility', 'admin_only');

        if (! $user->isStaff()) {
            // External collaboration foundation: clients may only upload into
            // categories where their participation is expected, and their
            // documents are always shared with the case team — never admin_only,
            // regardless of what the client submits.
            abort_unless(
                in_array($category, StageDefinitionService::CLIENT_UPLOAD_CATEGORIES, true),
                403,
                'This document category is not open for client upload.',
            );
            $visibility = 'shared';
        }

        $meta = $this->files->storeCaseDocument($case, $request->file('file'));

        // Only accept a workflow_item_id that belongs to this case.
        $workflowItemId = $request->input('workflow_item_id');
        $workflowItem = $workflowItemId ? $case->workflowItems()->find($workflowItemId) : null;
        if ($workflowItemId && ! $workflowItem) {
            $workflowItemId = null;
        }

        $document = $case->documents()->create([
            ...$meta,
            'workflow_item_id' => $workflowItemId,
            'uploaded_by' => $user->id,
            'title' => $request->title,
            'description' => $request->description,
            'category' => $category,
            'document_type' => $request->input('document_type', $category),
            'visibility' => $visibility,
            'upload_status' => 'uploaded',
        ]);

        $actor = $user->isStaff() ? $user->name : 'Client';
        $stageSuffix = $workflowItem ? " for {$workflowItem->title}" : '';

        $this->activity->log(
            'document.uploaded',
            "{$actor} uploaded {$document->original_filename}{$stageSuffix}",
            $case->id,
        );

        $notifyActor = $user->isStaff() ? $user->name : ($user->company?->name ?? 'Client');
        $this->notifications->notifyCase(
            $case,
            'document.uploaded',
            "{$notifyActor} uploaded {$document->original_filename}{$stageSuffix}",
            null,
            $user->id,
        );

        return (new CaseDocumentResource($document->load('uploader.roles')))->response()->setStatusCode(201);
    }

    public function download(Request $request, CaseDocument $document): StreamedResponse
    {
        $this->authorize('view', $document);

        abort_unless(Storage::disk('local')->exists($document->file_path), 404);

        return Storage::disk('local')->download($document->file_path, $document->original_filename);
    }

    public function destroy(CaseDocument $document): JsonResponse
    {
        $this->authorize('delete', $document);

        $caseId = $document->case_id;
        Storage::disk('local')->delete($document->file_path);
        $document->delete();

        $this->activity->log('document.deleted', "Deleted document {$document->title}", $caseId);

        return response()->json(['message' => 'Document deleted.']);
    }
}
