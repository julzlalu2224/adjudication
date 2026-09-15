<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreDocumentRequest;
use App\Http\Resources\CaseDocumentResource;
use App\Models\AdjudicationCase;
use App\Models\CaseDocument;
use App\Services\ActivityLogService;
use App\Services\FileStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CaseDocumentController extends Controller
{
    public function __construct(
        private FileStorageService $files,
        private ActivityLogService $activity,
    ) {}

    public function index(Request $request, AdjudicationCase $case): JsonResponse
    {
        $this->authorize('view', $case);

        $query = $case->documents()->with('uploader')->latest();

        // Clients are restricted to visible documents only.
        if (! $request->user()->isStaff()) {
            $query->whereIn('visibility', ['client_visible', 'shared']);
        }

        return CaseDocumentResource::collection($query->get())->response();
    }

    public function store(StoreDocumentRequest $request, AdjudicationCase $case): JsonResponse
    {
        $this->authorize('view', $case);

        // Clients may upload, but only as admin_only-equivalent client uploads is
        // out of MVP scope — restrict creation to staff for now.
        abort_unless($request->user()->isStaff(), 403, 'Only staff may upload documents.');

        $meta = $this->files->storeCaseDocument($case, $request->file('file'));

        $document = $case->documents()->create([
            ...$meta,
            'uploaded_by' => $request->user()->id,
            'title' => $request->title,
            'description' => $request->description,
            'category' => $request->input('category', 'general'),
            'document_type' => $request->input('document_type', 'general'),
            'visibility' => $request->input('visibility', 'admin_only'),
        ]);

        $this->activity->log('document.uploaded', "Uploaded document {$document->title}", $case->id);

        return (new CaseDocumentResource($document->load('uploader')))->response()->setStatusCode(201);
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
