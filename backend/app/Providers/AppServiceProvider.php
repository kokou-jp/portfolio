<?php

namespace App\Providers;

use App\Contracts\MailerGateway;
use App\Services\GmailService;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(MailerGateway::class, GmailService::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Toutes les URLs générées (liens de réinitialisation de mot de passe,
        // redirections) doivent être en HTTPS en production, même si le proxy
        // en amont ne transmet pas correctement le protocole d'origine.
        if ($this->app->environment('production')) {
            URL::forceScheme('https');
        }
    }
}
