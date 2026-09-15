<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreClientRequest;
use App\Http\Requests\UpdateClientRequest;
use App\Http\Resources\CaseResource;
use App\Http\Resources\CompanyResource;
use App\Http\Resources\UserResource;
use App\Models\Company;
use App\Services\ActivityLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ClientController extends Controller
{
    public function __construct(private ActivityLogService $activity) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Company::class);

        $clients = Company::clients()
            ->withCount('users', 'cases')
            ->when($request->search, fn ($q, $s) => $q->where('name', 'like', "%{$s}%"))
            ->latest()
            ->paginate(20);

        return CompanyResource::collection($clients)->response();
    }

    public function store(StoreClientRequest $request): JsonResponse
    {
        $this->authorize('create', Company::class);

        $data = $request->validated();
        $data['type'] = 'client';
        $data['slug'] = $this->uniqueSlug($data['name']);

        $client = Company::create($data);
        $this->activity->log('client.created', "Created client company {$client->name}");

        return (new CompanyResource($client))->response()->setStatusCode(201);
    }

    public function show(Company $client): JsonResponse
    {
        $this->authorize('view', $client);

        $client->loadCount('users', 'cases')->load('users.roles');

        return response()->json([
            'data' => new CompanyResource($client),
            'users' => UserResource::collection($client->users),
            'cases' => CaseResource::collection($client->cases()->with('assignedAdmin')->latest()->get()),
        ]);
    }

    public function update(UpdateClientRequest $request, Company $client): JsonResponse
    {
        $this->authorize('update', $client);

        $client->update($request->validated());
        $this->activity->log('client.updated', "Updated client company {$client->name}");

        return (new CompanyResource($client))->response();
    }

    /**
     * Client/company deletion is deliberately NOT supported yet. A soft
     * delete here leaves cases and users pointing at a now-invisible company
     * (their client_company_id/company_id are never touched — no DB-level
     * cascade fires on a soft delete) while the client's own login/portal
     * scoping keeps working off the raw column regardless — a confusing,
     * inconsistent state. Rather than silently allow that (or invent new
     * archive semantics/schema this batch doesn't call for), the endpoint is
     * kept — so an existing caller gets an explicit, understood rejection
     * instead of an unexplained 404 — but always refuses, the same
     * business-rule-failure convention (422 via ValidationException) used
     * elsewhere in this codebase (e.g. UserManagementService).
     */
    public function destroy(Company $client): JsonResponse
    {
        $this->authorize('delete', $client);

        throw ValidationException::withMessages([
            'client' => ['Client deletion is not currently supported.'],
        ]);
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name);
        $slug = $base;
        $i = 1;
        while (Company::where('slug', $slug)->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}
