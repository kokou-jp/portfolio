<?php

namespace Tests\Feature;

use App\Models\Post;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicPostsTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_posts_are_visible_without_filters(): void
    {
        Post::create([
            'title' => 'Article publié',
            'slug' => 'article-publie',
            'summary' => 'Un résumé',
            'content' => 'Du contenu',
            'status' => 'published',
        ]);
        Post::create([
            'title' => 'Brouillon',
            'slug' => 'brouillon',
            'summary' => 'Un résumé',
            'content' => 'Du contenu',
            'status' => 'draft',
        ]);

        $this->getJson('/api/posts')
            ->assertOk()
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.title', 'Article publié');
    }

    public function test_undefined_filters_do_not_hide_all_posts(): void
    {
        Post::create([
            'title' => 'Article publié',
            'slug' => 'article-publie',
            'summary' => 'Un résumé',
            'content' => 'Du contenu',
            'status' => 'published',
        ]);

        // C'est exactement la requête envoyée par le frontend avant correction.
        $this->getJson('/api/posts?search=&category=undefined&tag=undefined')
            ->assertOk()
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.title', 'Article publié');
    }

}
