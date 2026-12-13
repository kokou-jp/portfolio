<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Ajoute des en-têtes de sécurité à toutes les réponses de l'API.
 *
 * Le HTML de la SPA est servi par Cloudflare Workers ; ces en-têtes couvrent
 * donc principalement les réponses JSON de l'API.
 */
class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        /** @var Response $response */
        $response = $next($request);

        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

        // HSTS : l'API n'est exposée qu'en HTTPS via Render. On l'ajoute même si
        // la détection du proxy échoue (les navigateurs ignorent cet en-tête
        // reçu en clair, il n'y a donc aucun risque).
        if ($request->isSecure() || app()->environment('production')) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        return $response;
    }
}
