<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Détermine l'IP réelle du visiteur derrière le proxy de Render.
 *
 * Render ajoute l'IP de connexion à la *fin* de `X-Forwarded-For`. Faire
 * confiance aveuglément à cet en-tête (`trustProxies('*')`) permettrait à un
 * client d'envoyer un faux `X-Forwarded-For` et de contourner la limitation de
 * débit du login. On ne retient donc que la dernière valeur (celle ajoutée par
 * le proxy), puis on retire l'en-tête avant que Symfony ne le relise.
 */
class ResolveClientIp
{
    public function handle(Request $request, Closure $next): Response
    {
        $forwarded = $request->headers->get('X-Forwarded-For');

        if (is_string($forwarded) && $forwarded !== '') {
            $candidates = array_values(array_filter(
                array_map('trim', explode(',', $forwarded)),
                static fn (string $ip): bool => filter_var($ip, FILTER_VALIDATE_IP) !== false,
            ));

            if ($candidates !== []) {
                $request->server->set('REMOTE_ADDR', $candidates[count($candidates) - 1]);
            }
        }

        // Empêche Symfony/Laravel de recalculer l'IP à partir des en-têtes
        // fournis par le client.
        $request->headers->remove('X-Forwarded-For');
        $request->headers->remove('Forwarded');

        return $next($request);
    }
}
