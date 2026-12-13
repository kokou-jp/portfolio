<?php

namespace App\Jobs;

use App\Models\Message;
use App\Services\NotificationService;
use Illuminate\Foundation\Bus\Dispatchable;

/**
 * Prévient l'administrateur qu'un nouveau message de contact est arrivé.
 *
 * Ce job n'implémente volontairement pas `ShouldQueue` : il est exécuté après
 * l'envoi de la réponse HTTP (`dispatch(...)->afterResponse()`), grâce à
 * `fastcgi_finish_request` de PHP-FPM. Le visiteur n'attend donc jamais le
 * SMTP/Gmail, et aucune file de travail (worker) n'est nécessaire.
 */
class NotifyNewContactMessage
{
    use Dispatchable;

    public function __construct(public Message $message)
    {
    }

    public function handle(NotificationService $notifications): void
    {
        $message = $this->message;

        $notifications->send(
            (string) config('gmail.admin_email'),
            "[Portfolio Contact] Nouveau message: {$message->subject}",
            "Nouveau message de contact reçu de: {$message->name} ({$message->email})\n\n"
            . "Sujet: {$message->subject}\n\n"
            . "Message:\n{$message->message}\n\n"
            . "Ouvrir la conversation : " . rtrim((string) config('portfolio.frontend_url'), '/') . '/klouviAdmin/messages/' . $message->id,
            $message->email
        );
    }
}
