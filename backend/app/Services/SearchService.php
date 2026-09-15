<?php

namespace App\Services;

use App\Models\AdjudicationCase;
use App\Models\CaseDocument;
use App\Models\CaseParty;
use App\Models\Company;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

/**
 * Single entry point for platform-wide search. Scoping mirrors the existing
 * permission model exactly: staff (admin/super_admin) search globally,
 * clients are restricted to their own company's cases and to documents they
 * could already see via CaseDocumentController's visibility rule.
 */
class SearchService
{
    public const MIN_QUERY_LENGTH = 2;

    public function search(string $term, User $user, int $limit = 5): array
    {
        $term = trim($term);
        $limit = max(1, min(20, $limit));

        if (mb_strlen($term) < self::MIN_QUERY_LENGTH) {
            return [
                'query' => $term,
                'cases' => [],
                'documents' => [],
                'parties' => [],
                'companies' => [],
            ];
        }

        return [
            'query' => $term,
            'cases' => $this->searchCases($term, $user, $limit),
            'documents' => $this->searchDocuments($term, $user, $limit),
            'parties' => $this->searchParties($term, $user, $limit),
            // Companies are only meaningful to staff — clients only ever
            // operate within their own company and shouldn't discover others.
            'companies' => $user->isStaff() ? $this->searchCompanies($term, $limit) : [],
        ];
    }

    private function scopedCaseQuery(User $user): Builder
    {
        $query = AdjudicationCase::query();

        if (! $user->isStaff()) {
            $query->where('client_company_id', $user->company_id);
        }

        return $query;
    }

    private function searchCases(string $term, User $user, int $limit): array
    {
        $like = "%{$term}%";

        $cases = $this->scopedCaseQuery($user)
            ->where(function (Builder $q) use ($like) {
                $q->where('case_reference', 'like', $like)
                    ->orWhere('title', 'like', $like)
                    ->orWhere('description', 'like', $like)
                    ->orWhere('outcome', 'like', $like)
                    ->orWhere('case_summary', 'like', $like)
                    ->orWhere('status', 'like', $like)
                    // Workflow properties are search criteria only — a match
                    // surfaces the parent case, not a separate result group.
                    ->orWhereHas('workflowItems', function (Builder $wq) use ($like) {
                        $wq->where('title', 'like', $like)
                            ->orWhere('responsible_party', 'like', $like)
                            ->orWhere('status', 'like', $like);
                    });
            })
            ->with('clientCompany:id,name')
            ->latest('updated_at')
            ->limit($limit)
            ->get();

        return $cases->map(fn (AdjudicationCase $case) => [
            'id' => $case->id,
            'type' => 'case',
            'case_reference' => $case->case_reference,
            'title' => $case->title,
            'status' => $case->status,
            'client_company' => $case->clientCompany?->name,
            'match_context' => $this->firstMatchSnippet($term, [
                $case->description, $case->case_summary, $case->outcome,
            ]),
        ])->all();
    }

    private function searchDocuments(string $term, User $user, int $limit): array
    {
        $like = "%{$term}%";
        $caseIds = $this->scopedCaseQuery($user)->pluck('id');

        $query = CaseDocument::query()
            ->whereIn('case_id', $caseIds)
            ->where(function (Builder $q) use ($like) {
                $q->where('original_filename', 'like', $like)
                    ->orWhere('stored_filename', 'like', $like)
                    ->orWhere('category', 'like', $like)
                    ->orWhereHas('workflowItem', fn (Builder $wq) => $wq->where('title', 'like', $like));
            });

        if (! $user->isStaff()) {
            $query->whereIn('visibility', ['client_visible', 'shared']);
        }

        $documents = $query
            ->with(['case:id,case_reference,title', 'workflowItem:id,title', 'uploader:id,name'])
            ->latest()
            ->limit($limit)
            ->get();

        return $documents->map(fn (CaseDocument $doc) => [
            'id' => $doc->id,
            'type' => 'document',
            'filename' => $doc->original_filename,
            'category' => $doc->category,
            'workflow_stage' => $doc->workflowItem?->title,
            'case_id' => $doc->case_id,
            'case_reference' => $doc->case?->case_reference,
            'uploaded_by' => $doc->uploader?->name,
        ])->all();
    }

    private function searchParties(string $term, User $user, int $limit): array
    {
        $like = "%{$term}%";
        $caseIds = $this->scopedCaseQuery($user)->pluck('id');

        $parties = CaseParty::query()
            ->whereIn('case_id', $caseIds)
            ->where(function (Builder $q) use ($like) {
                $q->where('organisation', 'like', $like)
                    ->orWhere('name', 'like', $like)
                    ->orWhere('email', 'like', $like);
            })
            ->with('case:id,case_reference,title')
            ->limit($limit)
            ->get();

        return $parties->map(fn (CaseParty $party) => [
            'id' => $party->id,
            'type' => 'party',
            'name' => $party->name,
            'organisation' => $party->organisation,
            'role' => CaseParty::roleLabel($party->role),
            'case_id' => $party->case_id,
            'case_reference' => $party->case?->case_reference,
        ])->all();
    }

    private function searchCompanies(string $term, int $limit): array
    {
        $like = "%{$term}%";

        $companies = Company::query()
            ->where('name', 'like', $like)
            ->limit($limit)
            ->get();

        return $companies->map(fn (Company $company) => [
            'id' => $company->id,
            'type' => 'company',
            'name' => $company->name,
            'company_type' => $company->type,
        ])->all();
    }

    /**
     * Returns a short excerpt around the first matching long-text field,
     * so the UI can show a meaningful snippet rather than rendering
     * (potentially very long) description/summary text in full.
     */
    private function firstMatchSnippet(string $term, array $fields): ?string
    {
        foreach ($fields as $field) {
            if ($field && mb_stripos($field, $term) !== false) {
                return $this->snippet($field, $term);
            }
        }

        return null;
    }

    private function snippet(string $text, string $term, int $radius = 60): string
    {
        $pos = mb_stripos($text, $term);
        $start = max(0, $pos - $radius);
        $length = mb_strlen($term) + $radius * 2;
        $excerpt = trim(mb_substr($text, $start, $length));

        $prefix = $start > 0 ? '…' : '';
        $suffix = ($start + $length) < mb_strlen($text) ? '…' : '';

        return $prefix.$excerpt.$suffix;
    }
}
