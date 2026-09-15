<?php

use App\Http\Controllers\Api\Admin\CaseController as AdminCaseController;
use App\Http\Controllers\Api\Admin\ClientController;
use App\Http\Controllers\Api\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CaseDocumentController;
use App\Http\Controllers\Api\CaseWorkflowController;
use App\Http\Controllers\Api\Portal\CaseController as PortalCaseController;
use App\Http\Controllers\Api\Portal\DashboardController as PortalDashboardController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public
|--------------------------------------------------------------------------
*/
Route::post('/auth/login', [AuthController::class, 'login']);

/*
|--------------------------------------------------------------------------
| Authenticated
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    /* ---- Admin / Staff (super_admin, admin) ---- */
    Route::middleware('role:super_admin|admin')->prefix('admin')->group(function () {
        Route::get('/dashboard', [AdminDashboardController::class, 'index']);
        Route::apiResource('clients', ClientController::class);
        Route::apiResource('cases', AdminCaseController::class)->parameters(['cases' => 'case']);
        Route::get('/users', [UserController::class, 'index']);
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

    Route::get('/cases/{case}/workflow', [CaseWorkflowController::class, 'index']);
    Route::post('/cases/{case}/workflow', [CaseWorkflowController::class, 'store']);
    Route::put('/case-workflow-items/{item}', [CaseWorkflowController::class, 'update']);
});
