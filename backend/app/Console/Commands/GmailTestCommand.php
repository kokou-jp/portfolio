<?php

namespace App\Console\Commands;

use App\Services\NotificationService;
use Illuminate\Console\Command;

class GmailTestCommand extends Command
{
    protected $signature = 'gmail:test {--to= : Adresse destinataire (par défaut GMAIL_ADMIN_EMAIL)}';

    protected $description = 'Envoie un e-mail de test via Gmail API (ou le mailer de secours)';

    public function handle(NotificationService $notifications): int
    {
        $to = $this->option('to') ?: config('gmail.admin_email');

        if (! filter_var($to, FILTER_VALIDATE_EMAIL)) {
            $this->error("Adresse e-mail invalide : {$to}");

            return self::FAILURE;
        }

        $result = $notifications->send(
            (string) $to,
            '[Portfolio] Test de la passerelle de notifications',
            "Bonjour,\n\nCe message confirme que les notifications du portfolio fonctionnent.\n",
            null
        );

        if (! $result['sent']) {
            $this->error('Échec de l\'envoi : ' . ($result['error'] ?? 'erreur inconnue'));

            return self::FAILURE;
        }

        $this->info('Message envoyé via ' . $result['channel']
            . ($result['message_id'] ? ' (id Gmail : ' . $result['message_id'] . ')' : '') . '.');

        return self::SUCCESS;
    }
}
