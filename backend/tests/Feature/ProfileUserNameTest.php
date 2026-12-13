<?php

namespace Tests\Feature;

use App\Models\Profile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProfileUserNameTest extends TestCase
{
    use RefreshDatabase;

    private function admin(string $name = 'Ancien Nom'): User
    {
        return User::create([
            'name' => $name,
            'email' => 'admin@example.com',
            'password' => 'correct-password',
            'role' => 'ADMIN',
        ]);
    }

    private function profileFor(User $user): Profile
    {
        return Profile::create([
            'user_id' => $user->id,
            'title' => 'Développeur',
            'bio' => 'Bio courte',
        ]);
    }

    public function test_public_profile_exposes_the_user_name(): void
    {
        $admin = $this->admin('Jean Paul Klouvi');
        $this->profileFor($admin);

        $this->getJson('/api/profile')
            ->assertOk()
            ->assertJsonPath('data.user.name', 'Jean Paul Klouvi')
            // L'e-mail de l'admin ne doit pas fuiter sur l'endpoint public.
            ->assertJsonMissingPath('data.user.email');
    }

    public function test_admin_can_rename_the_user_from_the_profile_form(): void
    {
        $admin = $this->admin('Ancien Nom');
        $this->profileFor($admin);
        $this->actingAs($admin, 'sanctum');

        // Mise à jour partielle : seuls le nom et les champs du profil restent
        // facultatifs, ce qui permet de renommer sans renvoyer titre/bio.
        $this->putJson('/api/klouviAdmin/profile', [
            'name' => 'Jean Paul Klouvi',
        ])->assertOk()
            ->assertJsonPath('data.user.name', 'Jean Paul Klouvi')
            ->assertJsonPath('data.title', 'Développeur');

        $this->assertDatabaseHas('users', [
            'id' => $admin->id,
            'name' => 'Jean Paul Klouvi',
        ]);

        // Le nouveau nom est immédiatement visible publiquement.
        $this->getJson('/api/profile')
            ->assertOk()
            ->assertJsonPath('data.user.name', 'Jean Paul Klouvi');
    }

    public function test_name_is_required_when_provided(): void
    {
        $admin = $this->admin();
        $this->profileFor($admin);
        $this->actingAs($admin, 'sanctum');

        $this->putJson('/api/klouviAdmin/profile', [
            'name' => '',
        ])->assertStatus(422)
            ->assertJsonValidationErrors('name');
    }

    public function test_admin_profile_endpoint_returns_the_user(): void
    {
        $admin = $this->admin('Jean Paul');
        $this->profileFor($admin);
        $this->actingAs($admin, 'sanctum');

        $this->getJson('/api/klouviAdmin/profile')
            ->assertOk()
            ->assertJsonPath('data.user.name', 'Jean Paul')
            ->assertJsonPath('data.user.email', 'admin@example.com');
    }
}
