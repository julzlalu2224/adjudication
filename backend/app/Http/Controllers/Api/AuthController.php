<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\ActivityLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function __construct(private ActivityLogService $activity) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', $request->email)->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if (! $user->is_active) {
            throw ValidationException::withMessages([
                'email' => ['This account has been disabled.'],
            ]);
        }

        $user->forceFill(['last_login_at' => now()])->save();
        $user->load('company', 'roles');

        $token = $user->createToken($request->input('device_name', 'web'))->plainTextToken;

        $this->activity->log('user.login', "{$user->name} logged in", user: $user);

        return response()->json([
            'token' => $token,
            'user' => new UserResource($user),
            'redirect' => $user->isStaff() ? '/admin' : '/portal',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load('company', 'roles');

        return response()->json([
            'user' => new UserResource($user),
            'redirect' => $user->isStaff() ? '/admin' : '/portal',
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out.']);
    }
}
