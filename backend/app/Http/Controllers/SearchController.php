<?php

namespace App\Http\Controllers;

use App\Models\Certification;
use App\Models\CvFile;
use App\Models\Education;
use App\Models\Experience;
use App\Models\Media;
use App\Models\Message;
use App\Models\Post;
use App\Models\Project;
use App\Models\Setting;
use App\Models\Skill;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;

/**
 * Recherche globale dans l'administration.
 *
 * Une seule requête par type de contenu, avec unNombre maximal de résultats,
 * afin de rester rapide même avec beaucoup de données.
 */
class SearchController extends Controller
{
    private const LIMIT = 6;

    public function index(Request $request)
    {
        $term = trim((string) $request->input('q', ''));

        if (mb_strlen($term) < 2) {
            return response()->json([
                'success' => true,
                'data' => ['query' => $term, 'total' => 0, 'groups' => []],
            ]);
        }

        $groups = collect([
            $this->group('projects', 'Projets', 'folder', Project::class,
                ['title', 'slug', 'short_description', 'full_description'],
                fn ($item) => $item->title,
                fn ($item) => $item->short_description ?: $item->slug,
                '/klouviAdmin/projects/'),
            $this->group('posts', 'Articles', 'file-text', Post::class,
                ['title', 'slug', 'summary', 'content'],
                fn ($item) => $item->title,
                fn ($item) => $item->summary ?: $item->slug,
                '/klouviAdmin/posts/'),
            $this->group('messages', 'Messages', 'message-square', Message::class,
                ['name', 'email', 'subject', 'message'],
                fn ($item) => $item->name . ' — ' . $item->subject,
                fn ($item) => mb_strimwidth(str_replace("\n", ' ', $item->message), 0, 90, '…'),
                '/klouviAdmin/messages/',
                Schema::hasTable('message_replies')
                    ? fn ($query) => $query->orWhereHas('replies', function ($replyQuery) use ($term) {
                        $this->whereContains($replyQuery, ['body'], $term);
                    })
                    : null
            ),
            $this->group('skills', 'Compétences', 'code', Skill::class,
                ['name', 'category', 'icon_name'],
                fn ($item) => $item->name,
                fn ($item) => $item->category ?: 'Compétence',
                '/klouviAdmin/skills/'),
            $this->group('experiences', 'Expériences', 'briefcase', Experience::class,
                ['company', 'position', 'description', 'location'],
                fn ($item) => $item->position ?: $item->company,
                fn ($item) => $item->company,
                '/klouviAdmin/experiences/'),
            $this->group('educations', 'Formations', 'graduation-cap', Education::class,
                ['institution', 'degree', 'field_of_study', 'description'],
                fn ($item) => $item->degree ?: $item->institution,
                fn ($item) => $item->institution,
                '/klouviAdmin/educations/'),
            $this->group('certifications', 'Certifications', 'award', Certification::class,
                ['name', 'organization', 'credential_id'],
                fn ($item) => $item->name,
                fn ($item) => $item->organization ?: 'Certification',
                '/klouviAdmin/certifications/'),
            $this->group('media', 'Médias', 'image', Media::class,
                ['filename', 'mime_type', 'type'],
                fn ($item) => $item->filename,
                fn ($item) => $item->mime_type ?: 'Fichier',
                '/klouviAdmin/media'),
            $this->group('cv', 'CV', 'file', CvFile::class,
                ['version', 'url'],
                fn ($item) => 'CV — version ' . $item->version,
                fn ($item) => $item->is_active ? 'Publié' : 'Brouillon',
                '/klouviAdmin/cv'),
            $this->group('settings', 'Paramètres', 'settings', Setting::class,
                ['key', 'value'],
                fn ($item) => $item->key,
                fn ($item) => mb_strimwidth(strip_tags((string) $item->value), 0, 90, '…'),
                '/klouviAdmin/settings'),
        ])->filter(fn (array $group) => $group['items']->isNotEmpty())
            ->values();

        return response()->json([
            'success' => true,
            'data' => [
                'query' => $term,
                'total' => $groups->sum(fn (array $group) => $group['total']),
                'groups' => $groups->map(fn (array $group) => [
                    'key' => $group['key'],
                    'label' => $group['label'],
                    'icon' => $group['icon'],
                    'items' => $group['items']->values()->all(),
                    'total' => $group['total'],
                ])->all(),
            ],
        ]);
    }

    /**
     * @param class-string $model
     * @param array<int, string> $columns
     * @return array{key: string, label: string, icon: string, items: Collection, total: int}
     */
    private function group(
        string $key,
        string $label,
        string $icon,
        string $model,
        array $columns,
        callable $title,
        callable $subtitle,
        string $urlPrefix,
        ?callable $extra = null
    ): array {
        $term = request()->input('q', '');

        $query = $model::query();
        $this->whereContains($query, $columns, (string) $term);

        if ($extra) {
            $extra($query);
        }

        $total = (clone $query)->count();
        $items = $query->latest()->limit(self::LIMIT)->get()
            ->map(fn ($item) => [
                'id' => (string) $item->id,
                'title' => (string) $title($item),
                'subtitle' => (string) $subtitle($item),
                'url' => $urlPrefix . $item->id,
            ]);

        return compact('key', 'label', 'icon', 'items', 'total');
    }

    /**
     * Recherche insensible à la casse, compatible PostgreSQL et SQLite.
     *
     * @param mixed $query
     * @param array<int, string> $columns
     */
    private function whereContains($query, array $columns, string $term): void
    {
        $needle = '%' . mb_strtolower($term) . '%';

        $query->where(function ($group) use ($columns, $needle) {
            foreach ($columns as $column) {
                $group->orWhereRaw('LOWER("' . $column . '") LIKE ?', [$needle]);
            }
        });
    }
}
