<?php

namespace Tests\Feature;

use App\Models\PageView;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DashboardPopularPostsTest extends TestCase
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

    private function makePost(string $title, string $slug, string $status = 'published'): Post
    {
        return Post::create([
            'title' => $title,
            'slug' => $slug,
            'summary' => 'Résumé de test',
            'content' => 'Contenu de test',
            'status' => $status,
        ]);
    }

    public function test_popular_posts_falls_back_to_recent_published_posts(): void
    {
        $this->makePost('Premier article', 'premier');
        $this->makePost('Deuxième article', 'deuxieme');
        $this->makePost('Article brouillon', 'brouillon', 'draft');

        $response = $this->actingAs($this->admin(), 'sanctum')
            ->getJson('/api/klouviAdmin/dashboard/popular-posts')
            ->assertOk();

        $this->assertSame(2, count($response->json('data')));
        $this->assertSame('Premier article', $response->json('data.0.title'));
        $this->assertSame('Deuxième article', $response->json('data.1.title'));
        $this->assertSame('0', $response->json('data.0.views_count'));
    }

    public function test_popular_posts_are_sorted_by_real_view_count(): void
    {
        $admin = $this->admin();
        $least = $this->makePost('Peu consulté', 'peu-consulte');
        $most = $this->makePost('Très consulté', 'tres-consulte');

        for ($i = 0; $i < 6; $i++) {
            PageView::create([
                'page_path' => '/articles/tres-consulte',
                'trackable_type' => Post::class,
                'trackable_id' => $most->id,
            ]);
        }
        for ($i = 0; $i < 2; $i++) {
            PageView::create([
                'page_path' => '/articles/peu-consulte',
                'trackable_type' => Post::class,
                'trackable_id' => $least->id,
            ]);
        }

        $response = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/klouviAdmin/dashboard/popular-posts')
            ->assertOk();

        $this->assertSame('Très consulté', $response->json('data.0.title'));
        $this->assertSame('6', $response->json('data.0.views_count'));
        $this->assertSame('Peu consulté', $response->json('data.1.title'));
        $this->assertSame('2', $response->json('data.1.views_count'));
    }
}
