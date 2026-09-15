<?php

namespace App\Services;

use App\Models\AdjudicationCase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;

class FileStorageService
{
    /**
     * Store an uploaded case document on the private disk and return metadata.
     * Files are never exposed by public URL — downloads go through an authorized
     * controller action.
     */
    public function storeCaseDocument(AdjudicationCase $case, UploadedFile $file): array
    {
        $stored = Str::uuid()->toString().'.'.$file->getClientOriginalExtension();
        $directory = "cases/{$case->id}";

        $path = $file->storeAs($directory, $stored, 'local');

        return [
            'original_filename' => $file->getClientOriginalName(),
            'stored_filename' => $stored,
            'file_path' => $path,
            'mime_type' => $file->getClientMimeType(),
            'file_size' => $file->getSize(),
        ];
    }
}
