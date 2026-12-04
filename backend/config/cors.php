<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Laravel CORS Configuration
    |--------------------------------------------------------------------------
    */

    'paths' => ['api/*', 'login', 'forgot-password', 'logout', 'me'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_unique(array_filter(array_map(
        'trim',
        array_merge(
            [
                'http://localhost:3000',
                'http://localhost:5173',
                'http://127.0.0.1:3000',
                'http://127.0.0.1:5173',
                // Déploiement Cloudflare Workers actuel (URL publique de préversion).
                // Remplacer/compléter par le domaine custom via FRONTEND_URL.
                'https://portfolio.kokoujeanpaulklouvi3.workers.dev',
            ],
            explode(',', (string) env('FRONTEND_URL', ''))
        )
    )))),
    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,

];
