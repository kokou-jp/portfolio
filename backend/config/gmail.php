<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Gmail API (OAuth 2.0)
    |--------------------------------------------------------------------------
    |
    | Les identifiants OAuth proviennent obligatoirement de l'environnement.
    | Le compte Gmail utilisé doit avoir le scope "gmail.send" et l'adresse
    | d'expédition doit être une adresse vérifiée du compte (ou de l'alias).
    |
    */

    'enabled' => env('GMAIL_ENABLED', false),

    'client_id' => env('GMAIL_CLIENT_ID'),

    'client_secret' => env('GMAIL_CLIENT_SECRET'),

    'refresh_token' => env('GMAIL_REFRESH_TOKEN'),

    'from_address' => env('GMAIL_FROM_ADDRESS'),

    'from_name' => env('GMAIL_FROM_NAME', env('APP_NAME', 'Portfolio')),

    'admin_email' => env('GMAIL_ADMIN_EMAIL', env('MAIL_FROM_ADDRESS', 'admin@portfolio.com')),

    // Si Gmail échoue, on retombe sur le mailer Laravel (log en local, SMTP en prod).
    'fallback_to_mail' => env('GMAIL_FALLBACK_TO_MAIL', true),

];
