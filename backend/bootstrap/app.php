<?php

use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'role' => \Spatie\Permission\Middleware\RoleMiddleware::class,
            'permission' => \Spatie\Permission\Middleware\PermissionMiddleware::class,
            'role_or_permission' => \Spatie\Permission\Middleware\RoleOrPermissionMiddleware::class,
        ]);

        // This is an API-only application — there is no named `login` web
        // route to redirect to. Laravel's default (set by ApplicationBuilder)
        // is `redirectGuestsTo(fn () => route('login'))`, which throws a
        // RouteNotFoundException (surfacing as a raw 500, with a stack trace
        // when APP_DEBUG is on) for any unauthenticated request that doesn't
        // itself signal `Accept: application/json` — the frontend's Axios
        // client always does, but the API must behave correctly regardless
        // of what an arbitrary caller sends. Every api/* route never
        // redirects; `Authenticate::unauthenticated()` then throws a plain
        // AuthenticationException, which Laravel's default handler already
        // renders as a clean 401 JSON response.
        $middleware->redirectGuestsTo(fn ($request) => $request->is('api/*') ? null : route('login'));
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Laravel's own exception Handler::unauthenticated() independently
        // falls back to `redirect()->guest(route('login'))` whenever the
        // request doesn't "expect JSON" — regardless of the redirectGuestsTo
        // override above, since it applies its own `?? route('login')`
        // fallback at render time. This app is API-only and has no such
        // route, so without this override the same RouteNotFoundException
        // (raw 500, stack trace when APP_DEBUG is on) still occurs for any
        // api/* request that doesn't send `Accept: application/json`. This
        // renderer is scoped to AuthenticationException + api/* only — every
        // other exception (403/404/422/429/500) keeps the framework's normal
        // rendering.
        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json(['message' => 'Unauthenticated.'], 401);
            }
        });
    })->create();
