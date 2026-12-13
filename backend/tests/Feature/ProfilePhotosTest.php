<?php

namespace Tests\Feature;

use App\Models\Profile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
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

        $this->putJson('/api/klouviAdmin/profile', [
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

        $this->putJson('/api/klouviAdmin/profile', [
            'title' => 'Développeur',
            'bio' => 'Bio courte',
            'avatar_url' => $hero,
            'about_avatar_url' => null,
        ])->assertOk()
            ->assertJsonPath('data.avatar_url', $hero)
            ->assertJsonPath('data.about_avatar_url', null);
    }

    public function test_admin_can_upload_a_hero_photo_in_a_single_request(): void
    {
        Storage::fake('public');

        $admin = $this->admin();
        $this->actingAs($admin, 'sanctum');

        $profile = Profile::create([
            'user_id' => $admin->id,
            'title' => 'Développeur',
            'bio' => 'Bio courte',
        ]);

        $this->post('/api/klouviAdmin/profile/photo', [
            'file' => UploadedFile::fake()->create('hero.jpg', 120, 'image/jpeg'),
            'target' => 'hero',
        ])->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.id', $profile->id);

        $profile->refresh();

        $this->assertNotNull($profile->avatar_url);
        $this->assertStringContainsString('profile/', $profile->avatar_url);
        $this->assertNull($profile->about_avatar_url);

        // Le fichier est bien écrit dans le dossier dédié.
        $this->assertNotEmpty(Storage::disk('public')->files('profile'));
    }

    public function test_admin_can_attach_an_existing_media_url_to_the_about_photo(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin, 'sanctum');

        $profile = Profile::create([
            'user_id' => $admin->id,
            'title' => 'Développeur',
            'bio' => 'Bio courte',
            'avatar_url' => 'https://example.com/hero.jpg',
        ]);

        $about = 'https://example.supabase.co/storage/v1/object/public/portfolio/media/about.jpg';

        $this->postJson('/api/klouviAdmin/profile/photo-url', [
            'url' => $about,
            'target' => 'about',
        ])->assertOk()
            ->assertJsonPath('data.id', $profile->id)
            ->assertJsonPath('data.about_avatar_url', $about)
            // La photo du hero ne doit pas être modifiée.
            ->assertJsonPath('data.avatar_url', 'https://example.com/hero.jpg');

        $this->assertDatabaseHas('profiles', [
            'id' => $profile->id,
            'about_avatar_url' => $about,
        ]);
    }

    public function test_photo_only_update_does_not_require_title_and_bio(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin, 'sanctum');

        $profile = Profile::create([
            'user_id' => $admin->id,
            'title' => 'Développeur',
            'bio' => 'Bio courte',
        ]);

        $hero = 'https://example.supabase.co/storage/v1/object/public/portfolio/media/hero.jpg';

        $this->putJson('/api/klouviAdmin/profile', [
            'avatar_url' => $hero,
        ])->assertOk()
            ->assertJsonPath('data.avatar_url', $hero)
            ->assertJsonPath('data.title', 'Développeur')
            ->assertJsonPath('data.bio', 'Bio courte');

        $this->assertDatabaseHas('profiles', [
            'id' => $profile->id,
            'avatar_url' => $hero,
        ]);
    }
}
