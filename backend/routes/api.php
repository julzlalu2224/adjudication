<?php

use App\Http\Controllers\Api\Admin\ActivityController;
use App\Http\Controllers\Api\Admin\CaseController as AdminCaseController;
use App\Http\Controllers\Api\Admin\ClientController;
use App\Http\Controllers\Api\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\Admin\ReportingController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CaseAdjudicationAssessmentController;
use App\Http\Controllers\Api\CaseDocumentController;
use App\Http\Controllers\Api\CasePartyController;
use App\Http\Controllers\Api\CaseWorkflowController;
use App\Http\Controllers\Api\ContactController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\Portal\CaseController as PortalCaseController;
use App\Http\Controllers\Api\Portal\DashboardController as PortalDashboardController;
use App\Http\Controllers\Api\SearchController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public
|--------------------------------------------------------------------------
*/
Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:login');
Route::post('/auth/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:password-reset-request');
Route::post('/auth/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:password-reset');
Route::post('/contact', [ContactController::class, 'store'])->middleware('throttle:contact');

/*
|--------------------------------------------------------------------------
| Authenticated
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::put('/auth/password', [AuthController::class, 'changePassword']);

    /* ---- Admin / Staff (super_admin, admin) ---- */
    Route::middleware('role:super_admin|admin')->prefix('admin')->group(function () {
        Route::get('/dashboard', [AdminDashboardController::class, 'index']);
        Route::get('/activity', [ActivityController::class, 'index']);
        Route::apiResource('clients', ClientController::class);
        Route::apiResource('cases', AdminCaseController::class)->parameters(['cases' => 'case']);
        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store']);
        Route::put('/users/{user}', [UserController::class, 'update']);
        Route::post('/users/{user}/activate', [UserController::class, 'activate']);
        Route::post('/users/{user}/deactivate', [UserController::class, 'deactivate']);

        Route::prefix('reports')->group(function () {
            Route::get('/open-cases', [ReportingController::class, 'openCases']);
            Route::get('/cases-by-client', [ReportingController::class, 'casesByClient']);
            Route::get('/cases-by-referring-party', [ReportingController::class, 'casesByReferringParty']);
            Route::get('/cases-by-responding-party', [ReportingController::class, 'casesByRespondingParty']);
            Route::get('/upcoming-decisions', [ReportingController::class, 'upcomingDecisions']);
            Route::get('/overdue-workflow', [ReportingController::class, 'overdueWorkflow']);
            Route::get('/workflow-distribution', [ReportingController::class, 'workflowDistribution']);
            Route::get('/decision-outcomes', [ReportingController::class, 'decisionOutcomes']);
            Route::get('/{report}/export', [ReportingController::class, 'export']);
        });
    });

    /* ---- Client Portal ---- */
    Route::prefix('portal')->group(function () {
        Route::get('/dashboard', [PortalDashboardController::class, 'index']);
        Route::get('/cases', [PortalCaseController::class, 'index']);
        Route::get('/cases/{case}', [PortalCaseController::class, 'show']);
    });

    /* ---- Shared: documents & workflow (authorization via policies) ---- */
    Route::get('/cases/{case}/documents', [CaseDocumentController::class, 'index']);
    Route::post('/cases/{case}/documents', [CaseDocumentController::class, 'store']);
    Route::get('/documents/{document}/download', [CaseDocumentController::class, 'download'])
        ->name('documents.download');
    Route::delete('/documents/{document}', [CaseDocumentController::class, 'destroy']);

    Route::post('/cases/{case}/parties', [CasePartyController::class, 'store']);
    Route::put('/parties/{party}', [CasePartyController::class, 'update']);
    Route::delete('/parties/{party}', [CasePartyController::class, 'destroy']);

    /* ---- Pre-Adjudication intake & eligibility assessment (staff-edited;
       clients get a limited status view via CaseAdjudicationAssessmentResource) ---- */
    Route::get('/cases/{case}/assessment', [CaseAdjudicationAssessmentController::class, 'show']);
    Route::put('/cases/{case}/assessment', [CaseAdjudicationAssessmentController::class, 'update']);
    Route::post('/cases/{case}/assessment/confirm', [CaseAdjudicationAssessmentController::class, 'confirm']);
    Route::post('/cases/{case}/assessment/reopen', [CaseAdjudicationAssessmentController::class, 'reopen']);

    Route::get('/cases/{case}/workflow', [CaseWorkflowController::class, 'index']);
    Route::post('/cases/{case}/workflow', [CaseWorkflowController::class, 'store']);
    Route::put('/case-workflow-items/{item}', [CaseWorkflowController::class, 'update']);
    Route::post('/case-workflow-items/{item}/checklist', [CaseWorkflowController::class, 'checklist']);

    /* ---- Notifications (foundation) ---- */
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'markRead']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);

    /* ---- Global search (scoped by SearchService to the caller's role/company) ---- */
    Route::get('/search', [SearchController::class, 'index']);
});
