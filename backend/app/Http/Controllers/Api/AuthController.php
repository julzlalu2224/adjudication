<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ChangePasswordRequest;
use App\Http\Requests\ForgotPasswordRequest;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\ResetPasswordRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\ActivityLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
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

    /**
     * Self-service password change. Revokes every Sanctum token for the
     * user afterwards — including the one that authenticated this very
     * request — rather than trying to identify and spare the current token.
     * This matches the same all-tokens-revoked convention
     * UserManagementService::deactivate() already uses elsewhere in this
     * codebase, and errs on the side of security per product decision: the
     * frontend is expected to clear its local token and send the user back
     * to /login immediately after a successful change.
     */
    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $user = $request->user();

        if (! Hash::check($request->input('current_password'), $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['The provided password is incorrect.'],
            ]);
        }

        $user->forceFill(['password' => Hash::make($request->input('new_password'))])->save();
        $user->tokens()->delete();

        $this->activity->log('password.changed', "{$user->name} changed their password", user: $user);

        return response()->json([
            'message' => 'Password changed successfully. Please sign in again.',
        ]);
    }

    /**
     * Public forgot-password request. Always returns the same generic
     * response regardless of whether the email matches an account, and
     * regardless of whether that account is active — this deliberately
     * never calls Password::sendResetLink() for an unknown, inactive, or
     * soft-deleted account, so no reset token is ever generated for one and
     * the public response carries no information either way.
     */
    public function forgotPassword(ForgotPasswordRequest $request): JsonResponse
    {
        // The default query already excludes soft-deleted users (SoftDeletes
        // global scope), so a soft-deleted account simply won't be found.
        $user = User::where('email', $request->input('email'))->first();

        if ($user && $user->is_active) {
            Password::sendResetLink(['email' => $user->email]);
        }

        return response()->json([
            'message' => 'If an account exists for that email address, password reset instructions have been sent.',
        ]);
    }

    /**
     * Public password reset. Guards the same inactive/soft-deleted cases as
     * forgotPassword() before ever touching the broker — a reset token
     * generated before an account was deactivated must not become a way
     * around that deactivation. On success, every existing Sanctum token
     * for the user is revoked (a reset implies the old password may be
     * compromised) and the user is NOT automatically logged in.
     */
    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $genericFailure = fn () => response()->json([
            'message' => 'This password reset link is invalid or unavailable.',
        ], 422);

        $user = User::where('email', $request->input('email'))->first();

        if (! $user || ! $user->is_active) {
            return $genericFailure();
        }

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation') + ['token' => $request->input('token')],
            function (User $user, string $password) {
                $user->forceFill(['password' => Hash::make($password)])->save();
                $user->tokens()->delete();

                $this->activity->log('password.reset', "{$user->name} reset their password", user: $user);
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            return $genericFailure();
        }

        return response()->json([
            'message' => 'Your password has been reset. Please sign in with your new password.',
        ]);
    }
}
