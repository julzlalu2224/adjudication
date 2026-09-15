<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Case-level authorization is handled in the controller via the policy.
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'file' => ['required', 'file', 'max:20480', 'mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,jpg,jpeg,png,txt,csv'], // 20MB
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'category' => ['nullable', 'string', 'max:60'],
            'document_type' => ['nullable', 'string', 'max:60'],
            'visibility' => ['sometimes', Rule::in(['admin_only', 'client_visible', 'shared'])],
            'workflow_item_id' => ['nullable', 'exists:case_workflow_items,id'],
        ];
    }
}
