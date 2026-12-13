<?php

namespace Tests\Feature;

use App\Contracts\MailerGateway;
use App\Models\Message;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\Support\FakeMailerGateway;
use Tests\TestCase;

class GmailMessagingTest extends TestCase
{
    use RefreshDatabase;

    private FakeMailerGateway $mailer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->mailer = new FakeMailerGateway();
        $this->app->instance(MailerGateway::class, $this->mailer);
    }

    public function test_contact_message_notifies_admin_through_gmail(): void
    {
        config()->set('gmail.admin_email', 'admin@example.com');

        $this->postJson('/api/contact', [
            'name' => 'Alice',
            'email' => 'alice@example.com',
            'subject' => 'Bonjour',
            'message' => 'Je souhaite discuter d\'un projet ensemble.',
        ])->assertCreated()->assertJsonPath('notification_queued', true);

        $this->assertDatabaseHas('messages', ['email' => 'alice@example.com']);
        $this->assertCount(1, $this->mailer->messages);
        $this->assertSame('admin@example.com', $this->mailer->messages[0]['to']);
        $this->assertStringContainsString('Bonjour', $this->mailer->messages[0]['subject']);
    }

    public function test_admin_can_reply_to_a_message(): void
    {
        $admin = User::create([
            'name' => 'Admin',
            'email' => 'admin@example.com',
            'password' => Hash::make('password'),
            'role' => 'ADMIN',
        ]);

        $message = Message::create([
            'name' => 'Bob',
            'email' => 'bob@example.com',
            'subject' => 'Question',
            'message' => 'Bonjour, avez-vous des disponibilités ?',
            'is_read' => false,
        ]);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/klouviAdmin/messages/' . $message->id . '/reply', [
                'body' => 'Bonjour Bob, oui je suis disponible.',
            ])
            ->assertCreated();

        $this->assertCount(1, $this->mailer->messages);
        $this->assertSame('bob@example.com', $this->mailer->messages[0]['to']);
        $this->assertSame('Re: Question', $this->mailer->messages[0]['subject']);

        $this->assertDatabaseHas('message_replies', [
            'message_id' => $message->id,
            'channel' => 'gmail',
            'provider_message_id' => 'fake-1',
        ]);

        $this->assertDatabaseHas('messages', ['id' => $message->id, 'is_read' => true]);
    }

    public function test_gmail_status_endpoint_reports_configuration(): void
    {
        $admin = User::create([
            'name' => 'Admin',
            'email' => 'admin@example.com',
            'password' => Hash::make('password'),
            'role' => 'ADMIN',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/klouviAdmin/gmail/status')
            ->assertOk()
            ->assertJsonPath('data.configured', true)
            ->assertJsonPath('data.enabled', true);
    }

    public function test_password_reset_link_is_sent_through_gmail_and_can_be_used(): void
    {
        $user = User::create([
            'name' => 'Admin',
            'email' => 'admin@example.com',
            'password' => Hash::make('ancien-mot-de-passe'),
            'role' => 'ADMIN',
        ]);

        $this->postJson('/api/forgot-password', ['email' => $user->email])->assertOk();

        $this->assertCount(1, $this->mailer->messages);
        $this->assertSame($user->email, $this->mailer->messages[0]['to']);
        $this->assertStringContainsString('Réinitialisation', $this->mailer->messages[0]['subject']);

        // Le token stocké en base est haché : on relit le token brut depuis le lien envoyé.
        preg_match('/token=([^&\s]+)/', $this->mailer->messages[0]['body'], $matches);
        $this->assertNotEmpty($matches[1]);
        $token = urldecode($matches[1]);

        $this->postJson('/api/reset-password', [
            'email' => $user->email,
            'token' => $token,
            'password' => 'nouveau-mot-de-passe',
            'password_confirmation' => 'nouveau-mot-de-passe',
        ])->assertOk();

        $this->assertTrue(Hash::check('nouveau-mot-de-passe', $user->fresh()->password));
    }
}
