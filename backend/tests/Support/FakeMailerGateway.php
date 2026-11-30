<?php

namespace Tests\Support;

use App\Contracts\MailerGateway;

class FakeMailerGateway implements MailerGateway
{
    /** @var array<int, array{to: string, subject: string, body: string, reply_to: ?string, thread_id: ?string}> */
    public array $messages = [];

    public function isConfigured(): bool
    {
        return true;
    }

    public function isEnabled(): bool
    {
        return true;
    }

    public function verifyCredentials(): bool
    {
        return true;
    }

    public function send(
        string $to,
        string $subject,
        string $body,
        ?string $replyTo = null,
        ?string $threadId = null
    ): string {
        $id = 'fake-' . (count($this->messages) + 1);

        $this->messages[] = [
            'to' => $to,
            'subject' => $subject,
            'body' => $body,
            'reply_to' => $replyTo,
            'thread_id' => $threadId,
        ];

        return $id;
    }
}
