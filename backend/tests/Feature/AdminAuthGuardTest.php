<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminAuthGuardTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_admin_profile_returns_401_as_json(): void
    {
        $this->getJson('/api/klouviAdmin/profile')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Unauthenticated.');
    }

    public function test_unauthenticated_admin_profile_returns_401_without_json_accept_header(): void
    {
        // Un client qui n'envoie pas `Accept: application/json` doit aussi
        // recevoir un 401, et non un 500 (route "login" inexistante).
        $this->get('/api/klouviAdmin/profile')
            ->assertUnauthorized();
    }
}
