<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicCacheHeadersTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_collections_are_cacheable(): void
    {
        $this->getJson('/api/skills')
            ->assertOk()
            ->assertHeader('Cache-Control', 'max-age=60, public, stale-while-revalidate=300');
    }

    public function test_profile_is_never_publicly_cached(): void
    {
        // Le profil porte les photos : il doit refléter une sauvegarde admin
        // immédiatement, donc aucun cache HTTP partagé.
        $cacheControl = (string) $this->getJson('/api/profile')->headers->get('Cache-Control');

        $this->assertStringNotContainsString('public', $cacheControl);
        $this->assertStringNotContainsString('max-age', $cacheControl);
    }
}
