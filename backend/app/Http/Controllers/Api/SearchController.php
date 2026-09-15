<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\SearchService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    public function __construct(private SearchService $search) {}

    public function index(Request $request): JsonResponse
    {
        $term = (string) $request->query('q', '');
        $limit = (int) $request->query('limit', 5);

        return response()->json($this->search->search($term, $request->user(), $limit));
    }
}
