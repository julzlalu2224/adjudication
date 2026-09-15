<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\ReportingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportingController extends Controller
{
    public function __construct(private ReportingService $reports) {}

    /**
     * Row-level report producers + CSV column maps, keyed by the URL slug
     * used in the export route. Aggregate reports (open cases, workflow
     * distribution, decision outcomes) have no rows to export and are
     * intentionally absent here.
     *
     * @var array<string, array{produce: callable, columns: array<string,string>}>
     */
    private function exportable(): array
    {
        return [
            'cases-by-client' => [
                'produce' => fn (Request $r) => $this->reports->casesByClient($r->user(), $this->filters($r)),
                'columns' => [
                    'client' => 'Client', 'open_cases' => 'Open Cases', 'closed_cases' => 'Closed Cases',
                    'decision_due' => 'Decision Due', 'overdue' => 'Overdue',
                ],
            ],
            'cases-by-referring-party' => [
                'produce' => fn (Request $r) => $this->reports->casesByReferringParty($r->user(), $this->filters($r)),
                'columns' => ['name' => 'Referring Party', 'active_cases' => 'Active Cases', 'recently_closed' => 'Recently Closed'],
            ],
            'cases-by-responding-party' => [
                'produce' => fn (Request $r) => $this->reports->casesByRespondingParty($r->user(), $this->filters($r)),
                'columns' => ['name' => 'Responding Party', 'active_cases' => 'Active Cases', 'waiting_responses' => 'Waiting Responses'],
            ],
            'upcoming-decisions' => [
                'produce' => fn (Request $r) => $this->reports->upcomingDecisions($r->user(), $this->filters($r)),
                'columns' => [
                    'case_reference' => 'Case Reference', 'title' => 'Title', 'client_company' => 'Client',
                    'decision_due_date' => 'Decision Due', 'days_remaining' => 'Days Remaining',
                ],
            ],
            'overdue-workflow' => [
                'produce' => fn (Request $r) => $this->reports->overdueWorkflow($r->user(), $this->filters($r)),
                'columns' => [
                    'case_reference' => 'Case Reference', 'client_company' => 'Client', 'current_stage' => 'Current Stage',
                    'responsible_party' => 'Responsible Party', 'days_overdue' => 'Days Overdue',
                ],
            ],
        ];
    }

    private function filters(Request $request): array
    {
        return $request->only([
            'date_from', 'date_to', 'client_id', 'status', 'stage_key', 'priority', 'decision_status', 'sort', 'direction',
        ]);
    }

    public function openCases(Request $request): JsonResponse
    {
        return response()->json($this->reports->openCasesSummary($request->user(), $this->filters($request)));
    }

    public function casesByClient(Request $request): JsonResponse
    {
        return response()->json($this->reports->casesByClient($request->user(), $this->filters($request)));
    }

    public function casesByReferringParty(Request $request): JsonResponse
    {
        return response()->json($this->reports->casesByReferringParty($request->user(), $this->filters($request)));
    }

    public function casesByRespondingParty(Request $request): JsonResponse
    {
        return response()->json($this->reports->casesByRespondingParty($request->user(), $this->filters($request)));
    }

    public function upcomingDecisions(Request $request): JsonResponse
    {
        return response()->json($this->reports->upcomingDecisions($request->user(), $this->filters($request)));
    }

    public function overdueWorkflow(Request $request): JsonResponse
    {
        return response()->json($this->reports->overdueWorkflow($request->user(), $this->filters($request)));
    }

    public function workflowDistribution(Request $request): JsonResponse
    {
        return response()->json($this->reports->workflowDistribution($request->user(), $this->filters($request)));
    }

    public function decisionOutcomes(Request $request): JsonResponse
    {
        return response()->json($this->reports->decisionOutcomes($request->user(), $this->filters($request)));
    }

    public function export(Request $request, string $report): StreamedResponse
    {
        $exportable = $this->exportable();
        abort_unless(array_key_exists($report, $exportable), 404, 'This report does not support CSV export.');

        $rows = ($exportable[$report]['produce'])($request);
        $columns = $exportable[$report]['columns'];

        return response()->streamDownload(function () use ($rows, $columns) {
            $out = fopen('php://output', 'w');
            fputcsv($out, array_values($columns));
            foreach ($rows as $row) {
                fputcsv($out, array_map(fn (string $key) => $row[$key] ?? '', array_keys($columns)));
            }
            fclose($out);
        }, "{$report}.csv", ['Content-Type' => 'text/csv']);
    }
}
