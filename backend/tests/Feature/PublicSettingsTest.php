<?php

namespace Tests\Feature;

use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_share_buttons_setting_is_exposed_to_the_public_site(): void
    {
        $this->getJson('/api/settings/stats')
            ->assertOk()
            ->assertJsonPath('data.share_buttons_enabled', 'true');

        Setting::set('share_buttons_enabled', 'false');

        $this->getJson('/api/settings/stats')
            ->assertOk()
            ->assertJsonPath('data.share_buttons_enabled', 'false');
    }
}
