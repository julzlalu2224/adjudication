<?php

namespace App\Services;

use App\Models\AdjudicationCase;
use Illuminate\Support\Facades\DB;

class CaseReferenceService
{
    /**
     * Generate the next sequential case reference, e.g. ADJ-2026-0001.
     * The format lives here so it can be changed in one place later.
     */
    public function generate(?int $year = null): string
    {
        $year ??= (int) now()->format('Y');
        $prefix = "ADJ-{$year}-";

        return DB::transaction(function () use ($prefix) {
            $last = AdjudicationCase::withTrashed()
                ->where('case_reference', 'like', $prefix.'%')
                ->lockForUpdate()
                ->orderByDesc('case_reference')
                ->value('case_reference');

            $next = $last ? ((int) substr($last, strlen($prefix))) + 1 : 1;

            return $prefix.str_pad((string) $next, 4, '0', STR_PAD_LEFT);
        });
    }
}
