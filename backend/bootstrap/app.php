<?php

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
        // Render termine TLS en amont : on lui fait confiance pour le protocole,
        // l'hôte et le port. En revanche `X-Forwarded-For` n'est PAS trusté ici :
        // il est résolu par ResolveClientIp, qui ne garde que l'IP ajoutée par
        // le proxy (sinon un client pourrait usurper son IP et contourner le
        // rate limiting du login).
        $middleware->trustProxies(
            at: '*',
            headers: Request::HEADER_X_FORWARDED_PROTO
                | Request::HEADER_X_FORWARDED_HOST
                | Request::HEADER_X_FORWARDED_PORT,
        );

        // API sans session : ne jamais rediriger un invité vers une route
        // "login" (inexistante ici). On laisse remonter une AuthenticationException
        // que le handler transforme en JSON 401.
        $middleware->redirectGuestsTo(fn () => null);

        $middleware->append([
            \App\Http\Middleware\ResolveClientIp::class,
            \Illuminate\Http\Middleware\HandleCors::class,
            \App\Http\Middleware\SecurityHeaders::class,
        ]);

        $middleware->alias([
            'role' => \App\Http\Middleware\RoleMiddleware::class,
            'cache.public' => \App\Http\Middleware\CachePublicGet::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // L'API est sans session : une requête non authentifiée doit toujours
        // recevoir un JSON 401. Sans ce rendu explicite, Laravel tente de
        // rediriger vers une route "login" inexistante et renvoie un 500.
        $exceptions->render(function (\Illuminate\Auth\AuthenticationException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthenticated.',
                ], 401);
            }
        });
    })->create();
