<?php

namespace Tests\Feature;

use App\Models\Project;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjectVisibilityTest extends TestCase
{
    use RefreshDatabase;

    public function test_draft_projects_are_not_publicly_visible(): void
    {
        $draft = Project::create([
            'title' => 'Projet secret',
            'slug' => 'projet-secret',
            'short_description' => 'Brouillon',
            'status' => 'draft',
        ]);

        $published = Project::create([
            'title' => 'Projet public',
            'slug' => 'projet-public',
            'short_description' => 'Publié',
            'status' => 'published',
        ]);

        $this->getJson('/api/projects/' . $draft->slug)->assertNotFound();
        $this->getJson('/api/projects/' . $published->slug)->assertOk();
    }
}
