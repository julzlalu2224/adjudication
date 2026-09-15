<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class CaseDocument extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'case_id', 'workflow_item_id', 'uploaded_by', 'title', 'description', 'category', 'document_type',
        'visibility', 'original_filename', 'stored_filename', 'file_path',
        'mime_type', 'file_size', 'version', 'upload_status', 'metadata',
    ];

    protected $hidden = ['file_path', 'stored_filename'];

    protected function casts(): array
    {
        return [
            'file_size' => 'integer',
            'version' => 'integer',
            'metadata' => 'array',
        ];
    }

    public function case(): BelongsTo
    {
        return $this->belongsTo(AdjudicationCase::class, 'case_id');
    }

    public function workflowItem(): BelongsTo
    {
        return $this->belongsTo(CaseWorkflowItem::class, 'workflow_item_id');
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
