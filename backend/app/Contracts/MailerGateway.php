<?php

namespace App\Contracts;

use Throwable;

interface MailerGateway
{
    /**
     * Indique si la passerelle est correctement configurée et activée.
     */
    public function isConfigured(): bool;

    /**
     * Indique si la passerelle doit être utilisée (activée + configurée).
     */
    public function isEnabled(): bool;

    /**
     * Vérifie que les identifiants permettent bien d'envoyer des messages.
     */
    public function verifyCredentials(): bool;

    /**
     * Envoie un message et renvoie l'identifiant renvoyé par le fournisseur.
     *
     * @throws Throwable
     */
    public function send(
        string $to,
        string $subject,
        string $body,
        ?string $replyTo = null,
        ?string $threadId = null
    ): string;
}
