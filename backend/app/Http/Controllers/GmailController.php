<?php

namespace App\Http\Controllers;

use App\Contracts\MailerGateway;
use App\Services\NotificationService;
use Illuminate\Http\Request;

class GmailController extends Controller
{
    public function __construct(protected NotificationService $notifications)
    {
    }

    /**
     * État de la configuration Gmail (sans exposer les secrets).
     */
    public function status(MailerGateway $gmail)
    {
        return response()->json([
            'success' => true,
            'data' => [
                'configured' => $gmail->isConfigured(),
                'enabled' => $gmail->isEnabled(),
                'credentials_valid' => $gmail->isConfigured() ? $gmail->verifyCredentials() : false,
                'from_address' => config('gmail.from_address'),
                'admin_email' => config('gmail.admin_email'),
                'fallback_to_mail' => (bool) config('gmail.fallback_to_mail'),
            ],
        ]);
    }

    /**
     * Envoie un message de test pour valider la passerelle complète.
     */
    public function test(Request $request)
    {
        $validated = $request->validate([
            'to' => 'nullable|email|max:255',
        ]);

        $to = $validated['to'] ?? (string) config('gmail.admin_email');

        $result = $this->notifications->send(
            $to,
            '[Portfolio] Test de la passerelle de notifications',
            "Bonjour,\n\nCe message confirme que les notifications du portfolio fonctionnent.\n",
            null
        );

        return response()->json([
            'success' => $result['sent'],
            'message' => $result['sent']
                ? 'Message de test envoyé via ' . $result['channel'] . '.'
                : 'Échec de l\'envoi du message de test.',
            'data' => $result,
        ], $result['sent'] ? 200 : 502);
    }
}
