<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CaseDocumentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'case_id' => $this->case_id,
            'title' => $this->title,
            'description' => $this->description,
            'category' => $this->category,
            'document_type' => $this->document_type,
            'visibility' => $this->visibility,
            'original_filename' => $this->original_filename,
            'mime_type' => $this->mime_type,
            'file_size' => $this->file_size,
            'version' => $this->version,
            'uploaded_by' => new UserResource($this->whenLoaded('uploader')),
            'download_url' => route('documents.download', $this->id),
            'created_at' => $this->created_at,
        ];
    }
}
