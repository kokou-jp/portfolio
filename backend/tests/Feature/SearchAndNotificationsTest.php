<?php

namespace Tests\Feature;

use App\Models\Message;
use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SearchAndNotificationsTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::create([
            'name' => 'Admin',
            'email' => 'admin@example.com',
            'password' => Hash::make('password'),
            'role' => 'ADMIN',
        ]);
    }

    public function test_global_search_finds_content_across_modules(): void
    {
        $admin = $this->admin();

        Project::create([
            'title' => 'Portfolio Laravel',
            'slug' => 'portfolio-laravel',
            'short_description' => 'Une application de démonstration',
            'status' => 'published',
        ]);

        Message::create([
            'name' => 'Alice',
            'email' => 'alice@example.com',
            'subject' => 'Question sur le portfolio',
            'message' => 'Bonjour, avez-vous des disponibilités ?',
        ]);

        $response = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/klouviAdmin/search?q=portfolio')
            ->assertOk();

        $keys = collect($response->json('data.groups'))->pluck('key')->all();
        $this->assertContains('projects', $keys);
        $this->assertContains('messages', $keys);
        $this->assertGreaterThanOrEqual(2, $response->json('data.total'));
    }

    public function test_global_search_requires_two_characters(): void
    {
        $this->actingAs($this->admin(), 'sanctum')
            ->getJson('/api/klouviAdmin/search?q=a')
            ->assertOk()
            ->assertJsonPath('data.total', 0)
            ->assertJsonPath('data.groups', []);
    }

    public function test_notifications_report_real_unread_messages(): void
    {
        $admin = $this->admin();

        Message::create([
            'name' => 'Bob',
            'email' => 'bob@example.com',
            'subject' => 'Urgent',
            'message' => 'Bonjour, j\'ai une question importante.',
            'is_read' => false,
        ]);

        Message::create([
            'name' => 'Claire',
            'email' => 'claire@example.com',
            'subject' => 'Déjà traité',
            'message' => 'Merci pour votre retour précédent.',
            'is_read' => true,
        ]);

        $response = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/klouviAdmin/notifications')
            ->assertOk();

        $this->assertSame(1, $response->json('data.unread_count'));
        $this->assertCount(2, $response->json('data.items'));
        $this->assertSame('message', $response->json('data.items.0.type'));
        $this->assertTrue($response->json('data.items.0.is_read') === false);
        $this->assertStringContainsString('/klouviAdmin/messages/', $response->json('data.items.0.url'));
    }

    public function test_conversations_are_sorted_by_latest_reply(): void
    {
        $admin = $this->admin();

        $old = Message::create([
            'name' => 'Ancien',
            'email' => 'ancien@example.com',
            'subject' => 'Ancien',
            'message' => 'Bonjour, ceci est un ancien message.',
        ]);
        $old->replies()->create([
            'body' => 'Une réponse très récente.',
            'channel' => 'gmail',
        ]);
        $old->update(['created_at' => now()->subDays(10)]);

        Message::create([
            'name' => 'Récent',
            'email' => 'recent@example.com',
            'subject' => 'Récent',
            'message' => 'Bonjour, ceci est un message récent sans réponse.',
            'created_at' => now()->subDay(),
        ]);

        $response = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/klouviAdmin/messages?per_page=50')
            ->assertOk();

        $this->assertSame('Ancien', $response->json('data.data.0.name'));
        $this->assertDatabaseCount('message_replies', 1);
    }

    public function test_message_can_be_marked_unread_and_list_exposes_global_count(): void
    {
        $admin = $this->admin();

        $message = Message::create([
            'name' => 'Dan',
            'email' => 'dan@example.com',
            'subject' => 'Statut',
            'message' => 'Bonjour, merci de me tenir informé.',
            'is_read' => true,
        ]);

        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/klouviAdmin/messages/' . $message->id . '/unread')
            ->assertOk()
            ->assertJsonPath('data.is_read', false);

        $this->getJson('/api/klouviAdmin/messages')
            ->assertOk()
            ->assertJsonPath('unread_count', 1);
    }
}
