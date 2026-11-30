<?php

namespace App\Services;

use App\Contracts\MailerGateway;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;
use Throwable;

/**
 * Envoi de messages via l'API REST officielle de Gmail.
 *
 * Authentification OAuth 2.0 avec refresh token : aucun écran de consentement
 * n'est nécessaire au moment de l'envoi. L'access token est mis en cache.
 */
class GmailService implements MailerGateway
{
    private const TOKEN_URL = 'https://oauth2.googleapis.com/token';

    private const SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

    private const CACHE_KEY = 'gmail:access_token';

    public function isConfigured(): bool
    {
        return filled(config('gmail.client_id'))
            && filled(config('gmail.client_secret'))
            && filled(config('gmail.refresh_token'))
            && filled(config('gmail.from_address'));
    }

    public function isEnabled(): bool
    {
        return (bool) config('gmail.enabled') && $this->isConfigured();
    }

    /**
     * Vérifie que le refresh token permet d'obtenir un access token.
     */
    public function verifyCredentials(): bool
    {
        if (! $this->isConfigured()) {
            return false;
        }

        try {
            return filled($this->accessToken(true));
        } catch (Throwable $exception) {
            Log::warning('Gmail: impossible de rafraîchir le jeton OAuth.', [
                'error' => $exception->getMessage(),
            ]);

            return false;
        }
    }

    public function send(
        string $to,
        string $subject,
        string $body,
        ?string $replyTo = null,
        ?string $threadId = null
    ): string {
        if (! $this->isConfigured()) {
            throw new \RuntimeException('Gmail API n\'est pas configuré (voir variables GMAIL_*).');
        }

        $email = (new Email())
            ->from(new Address((string) config('gmail.from_address'), (string) config('gmail.from_name')))
            ->to(new Address($to))
            ->subject($subject)
            ->text($body);

        if ($replyTo) {
            $email->replyTo(new Address($replyTo));
        }

        // L'API Gmail attend un message MIME encodé en base64url.
        $payload = ['raw' => rtrim(strtr(base64_encode($email->toString()), '+/', '-_'), '=')];

        if ($threadId) {
            $payload['threadId'] = $threadId;
        }

        $response = Http::withToken($this->accessToken())
            ->timeout(20)
            ->post(self::SEND_URL, $payload);

        if (! $response->successful()) {
            throw new \RuntimeException(
                'Gmail API a répondu ' . $response->status() . ' : ' . $response->body()
            );
        }

        $id = (string) $response->json('id');

        Log::info('Gmail: message envoyé.', ['gmail_message_id' => $id, 'to' => $to]);

        return $id;
    }

    private function accessToken(bool $force = false): string
    {
        if (! $force) {
            $cached = Cache::get(self::CACHE_KEY);
            if (is_string($cached) && $cached !== '') {
                return $cached;
            }
        }

        $response = Http::asForm()
            ->timeout(10)
            ->post(self::TOKEN_URL, [
                'client_id' => (string) config('gmail.client_id'),
                'client_secret' => (string) config('gmail.client_secret'),
                'refresh_token' => (string) config('gmail.refresh_token'),
                'grant_type' => 'refresh_token',
            ]);

        if (! $response->successful()) {
            throw new \RuntimeException(
                'OAuth Gmail a répondu ' . $response->status() . ' : ' . $response->body()
            );
        }

        $token = $response->json('access_token');

        if (! is_string($token) || $token === '') {
            throw new \RuntimeException('OAuth Gmail n\'a pas renvoyé d\'access token.');
        }

        $ttl = max(60, ((int) $response->json('expires_in', 3600)) - 60);
        Cache::put(self::CACHE_KEY, $token, now()->addSeconds($ttl));

        return $token;
    }
}
