<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Ajoute des en-têtes de cache navigateur aux réponses publiques en lecture
 * seule. Les données du portfolio changent peu : cela évite de re-télécharger
 * le même JSON à chaque navigation, tout en gardant une fraîcheur courte.
 */
class CachePublicGet
{
    public function handle(Request $request, Closure $next, string $maxAge = '120', string $staleWhileRevalidate = '600'): Response
    {
        $response = $next($request);

        if (! $request->isMethod('GET') || ! $response->isSuccessful()) {
            return $response;
        }

        // Symfony renseigne par défaut « no-cache, private » sur toute réponse.
        // Ce middleware n'est monté que sur des routes publiques explicites :
        // on ne respecte donc que l'interdiction absolue de stockage.
        $existing = (string) $response->headers->get('Cache-Control', '');
        if (str_contains($existing, 'no-store')) {
            return $response;
        }

        $response->headers->set(
            'Cache-Control',
            "public, max-age={$maxAge}, stale-while-revalidate={$staleWhileRevalidate}"
        );

        // Les réponses varient selon l'origine CORS : indispensable pour ne pas
        // servir un en-tête Access-Control-Allow-Origin incorrect depuis un cache.
        $response->headers->set('Vary', 'Origin', false);

        return $response;
    }
}
