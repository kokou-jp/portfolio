<?php

namespace App\Services;

use App\Contracts\MailerGateway;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

/**
 * Point d'entrée unique pour toutes les notifications sortantes.
 *
 * Utilise Gmail API quand elle est disponible et retombe sur le mailer
 * Laravel (SMTP en production, log en local) en cas d'erreur.
 */
class NotificationService
{
    public function __construct(protected MailerGateway $mailer)
    {
    }

    /**
     * @return array{sent: bool, channel: ?string, message_id: ?string, error: ?string}
     */
    public function send(
        string $to,
        string $subject,
        string $body,
        ?string $replyTo = null,
        ?string $threadId = null
    ): array {
        if ($this->mailer->isEnabled()) {
            try {
                $id = $this->mailer->send($to, $subject, $body, $replyTo, $threadId);

                return ['sent' => true, 'channel' => 'gmail', 'message_id' => $id, 'error' => null];
            } catch (Throwable $exception) {
                Log::warning('Gmail: envoi impossible, bascule sur le mailer Laravel.', [
                    'to' => $to,
                    'error' => $exception->getMessage(),
                ]);

                if (! config('gmail.fallback_to_mail')) {
                    return ['sent' => false, 'channel' => null, 'message_id' => null, 'error' => $exception->getMessage()];
                }
            }
        }

        try {
            Mail::raw($body, function ($message) use ($to, $subject, $replyTo) {
                $message->to($to)->subject($subject);

                if ($replyTo) {
                    $message->replyTo($replyTo);
                }
            });

            return ['sent' => true, 'channel' => 'mail', 'message_id' => null, 'error' => null];
        } catch (Throwable $exception) {
            Log::error('Notification: échec de l\'envoi via le mailer Laravel.', [
                'to' => $to,
                'error' => $exception->getMessage(),
            ]);

            return ['sent' => false, 'channel' => null, 'message_id' => null, 'error' => $exception->getMessage()];
        }
    }
}
