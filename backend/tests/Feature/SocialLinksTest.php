<?php

namespace Tests\Feature;

use App\Models\Profile;
use App\Models\SocialLink;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SocialLinksTest extends TestCase
{
    use RefreshDatabase;

    private function makeProfile(string $title): Profile
    {
        $user = User::create([
            'name' => $title,
            'email' => strtolower(str_replace(' ', '.', $title)) . '@example.com',
            'password' => Hash::make('password'),
            'role' => 'ADMIN',
        ]);

        return Profile::create(['user_id' => $user->id, 'title' => $title]);
    }

    private function link(Profile $profile, string $platform, string $url, int $order = 1): SocialLink
    {
        return SocialLink::create([
            'profile_id' => $profile->id,
            'platform' => $platform,
            'url' => $url,
            'icon' => strtolower($platform),
            'sort_order' => $order,
            'is_active' => true,
        ]);
    }

    public function test_public_endpoint_only_exposes_the_primary_profile(): void
    {
        $primary = $this->makeProfile('Developpeur');
        $orphan = $this->makeProfile('Ancien profil');

        $this->link($primary, 'GitHub', 'https://github.com/klouvi', 1);
        $this->link($orphan, 'GitHub', 'https://github.com/ancien', 1);
        $this->link($orphan, 'LinkedIn', 'https://linkedin.com/in/ancien', 2);

        $this->getJson('/api/social-links')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.url', 'https://github.com/klouvi');
    }

    public function test_duplicate_platforms_are_collapsed(): void
    {
        $primary = $this->makeProfile('Developpeur');

        $this->link($primary, 'GitHub', 'https://github.com/klouvi', 1);
        $this->link($primary, 'github', 'https://github.com/klouvi2', 2);

        $this->getJson('/api/social-links')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.url', 'https://github.com/klouvi');
    }

    public function test_inactive_links_are_not_exposed(): void
    {
        $primary = $this->makeProfile('Developpeur');

        $this->link($primary, 'GitHub', 'https://github.com/klouvi')
            ->update(['is_active' => false]);

        $this->getJson('/api/social-links')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }
}
