<?php

namespace Tests\Feature;

use App\Models\Profile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProfilePhotosTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::create([
            'name' => 'Admin',
            'email' => 'admin@example.com',
            'password' => 'correct-password',
            'role' => 'ADMIN',
        ]);
    }

    public function test_admin_can_store_distinct_hero_and_about_photos(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin, 'sanctum');

        Profile::create([
            'user_id' => $admin->id,
            'title' => 'Développeur',
            'bio' => 'Bio courte',
            'avatar_url' => 'https://example.com/hero.jpg',
        ]);

        $hero = 'https://example.supabase.co/storage/v1/object/public/portfolio/media/hero.jpg';
        $about = 'https://example.supabase.co/storage/v1/object/public/portfolio/media/about.jpg';

        $this->putJson('/api/admin/profile', [
            'title' => 'Développeur',
            'bio' => 'Bio courte',
            'avatar_url' => $hero,
            'about_avatar_url' => $about,
        ])->assertOk()
            ->assertJsonPath('data.avatar_url', $hero)
            ->assertJsonPath('data.about_avatar_url', $about);

        $this->assertDatabaseHas('profiles', [
            'avatar_url' => $hero,
            'about_avatar_url' => $about,
        ]);

        // Les deux photos sont bien exposées publiquement.
        $this->getJson('/api/profile')
            ->assertOk()
            ->assertJsonPath('data.avatar_url', $hero)
            ->assertJsonPath('data.about_avatar_url', $about);
    }

    public function test_about_photo_can_be_cleared_without_touching_the_hero_photo(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin, 'sanctum');

        $hero = 'https://example.com/hero.jpg';
        Profile::create([
            'user_id' => $admin->id,
            'title' => 'Développeur',
            'bio' => 'Bio courte',
            'avatar_url' => $hero,
            'about_avatar_url' => 'https://example.com/about.jpg',
        ]);

        $this->putJson('/api/admin/profile', [
            'title' => 'Développeur',
            'bio' => 'Bio courte',
            'avatar_url' => $hero,
            'about_avatar_url' => null,
        ])->assertOk()
            ->assertJsonPath('data.avatar_url', $hero)
            ->assertJsonPath('data.about_avatar_url', null);
    }
}
