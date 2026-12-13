<?php

namespace App\Http\Controllers;

use App\Models\Media;
use App\Models\Profile;
use App\Models\SocialLink;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Throwable;

class ProfileController extends Controller
{
    /** Mimetypes acceptés pour les photos de profil. */
    private const PHOTO_MIMES = 'jpg,jpeg,png,gif,webp';

    /** Dossier de stockage dédié aux photos de profil. */
    private const PHOTO_FOLDER = 'profile';

    /**
     * Get the public profile with social links.
     */
    public function show()
    {
        // En public on expose uniquement l'identifiant et le nom de l'utilisateur
        // (pas l'e-mail).
        $profile = Profile::with(['socialLinks', 'user:id,name'])->first();
        
        if (!$profile) {
            return response()->json([
                'success' => false,
                'message' => 'Profil non configuré.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $profile
        ]);
    }

    /**
     * Get profile for admin editing (Admin).
     */
    public function adminShow()
    {
        $profile = Profile::with(['socialLinks', 'user'])->first();

        if (!$profile) {
            return response()->json([
                'success' => false,
                'message' => 'Profil non configuré.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $profile
        ]);
    }

    /**
     * Update profile details (Admin).
     *
     * `title` et `bio` sont facultatifs pour permettre les mises à jour
     * partielles (par exemple envoyer uniquement une nouvelle photo).
     */
    public function update(Request $request)
    {
        $validated = $request->validate([
            // Le nom appartient à la table `users`, pas à `profiles`.
            'name' => 'sometimes|required|string|max:255',
            'title' => 'sometimes|required|string|max:255',
            'bio' => 'sometimes|required|string',
            'location' => 'nullable|string|max:255',
            'availability_status' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:255',
            'avatar_url' => 'nullable|url',
            'about_avatar_url' => 'nullable|url',
            'long_bio' => 'nullable|string',
        ]);

        $newName = $validated['name'] ?? null;
        unset($validated['name']);

        $profile = Profile::first();

        if (!$profile) {
            $profile = new Profile([
                'title' => $validated['title'] ?? 'Développeur',
                'bio' => $validated['bio'] ?? '',
            ]);
        }

        // If user is authenticated, associate user_id
        if (auth()->check()) {
            $profile->user_id = auth()->id();
        }

        $profile->fill($validated);
        $profile->save();

        // Le nom est stocké dans la table `users` : on met à jour l'utilisateur
        // rattaché au profil (ou l'admin connecté à défaut).
        if ($newName !== null) {
            $targetUser = $profile->user ?: (auth()->check() ? auth()->user() : null);

            if ($targetUser) {
                $targetUser->name = $newName;
                $targetUser->save();
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Profil mis à jour avec succès.',
            'data' => $profile->fresh()->load(['socialLinks', 'user'])
        ]);
    }

    /**
     * Upload a profile photo and save it in a single request (Admin).
     *
     * Contrairement à l'ancien flux (upload média puis PUT profil), cette
     * route enregistre le fichier ET l'URL sur le profil dans la même
     * requête : il n'y a plus de second appel qui pouvait échouer et laisser
     * la photo uniquement dans la médiathèque.
     */
    public function uploadPhoto(Request $request)
    {
        $validated = $request->validate([
            'file' => 'required|file|max:10240|mimes:' . self::PHOTO_MIMES,
            'target' => 'required|string|in:hero,about',
        ]);

        $file = $request->file('file');

        if (! $file->isValid()) {
            return response()->json([
                'success' => false,
                'message' => 'Fichier de téléchargement invalide.'
            ], 400);
        }

        // Nouveau dossier dédié : les photos de profil ne sont plus mélangées
        // avec les autres médias de la bibliothèque.
        $path = $file->store(self::PHOTO_FOLDER, 'public');

        if ($path === false || $path === '') {
            return response()->json([
                'success' => false,
                'message' => "L'enregistrement du fichier a échoué. Vérifiez la configuration du stockage (S3/Supabase).",
            ], 500);
        }

        $url = Storage::disk('public')->url($path);

        $profile = $this->currentProfile();
        $column = $validated['target'] === 'about' ? 'about_avatar_url' : 'avatar_url';
        $profile->{$column} = $url;
        $profile->save();

        // On garde aussi une trace dans la médiathèque (sans bloquer la sauvegarde).
        try {
            Media::create([
                'filename' => $file->getClientOriginalName(),
                'path' => $path,
                'url' => $url,
                'mime_type' => $file->getMimeType() ?: 'image/jpeg',
                'file_size' => $file->getSize(),
                'type' => 'image',
            ]);
        } catch (Throwable $e) {
            Log::warning('Photo de profil enregistrée mais ajout médiathèque impossible', [
                'path' => $path,
                'error' => $e->getMessage(),
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Photo de profil enregistrée.',
            'url' => $url,
            'data' => $profile->fresh()->load(['socialLinks', 'user']),
        ]);
    }

    /**
     * Attach an existing image URL to the profile (Admin).
     *
     * Utilisé par le sélecteur de médiathèque pour réutiliser une image déjà
     * importée, sans dépendre des champs titre/bio du formulaire.
     */
    public function updatePhotoUrl(Request $request)
    {
        $validated = $request->validate([
            'url' => 'required|url',
            'target' => 'required|string|in:hero,about',
        ]);

        $profile = $this->currentProfile();
        $column = $validated['target'] === 'about' ? 'about_avatar_url' : 'avatar_url';
        $profile->{$column} = $validated['url'];
        $profile->save();

        return response()->json([
            'success' => true,
            'message' => 'Photo de profil enregistrée.',
            'url' => $validated['url'],
            'data' => $profile->fresh()->load(['socialLinks', 'user']),
        ]);
    }

    /**
     * Récupère le profil unique, ou en prépare un nouveau rattaché à l'admin.
     */
    private function currentProfile(): Profile
    {
        $profile = Profile::first();

        if ($profile) {
            return $profile;
        }

        $profile = new Profile([
            'title' => 'Développeur',
            'bio' => '',
        ]);

        if (auth()->check()) {
            $profile->user_id = auth()->id();
        }

        return $profile;
    }

    /**
     * Get active social links.
     */
    /**
     * Get the active social links of the primary profile (public + admin).
     *
     * On se limite au profil principal (`Profile::first()`, le même que celui
     * affiché et édité) : plusieurs profils ont existé et l'ancienne requête
     * renvoyait leurs liens à tous, ce qui affichait chaque icône en double.
     */
    public function socialLinks()
    {
        $profile = Profile::first();

        $links = $profile
            ? $profile->socialLinks()->where('is_active', true)->orderBy('sort_order')->get()
            : collect();

        // Filet de sécurité : une plateforme ne doit apparaître qu'une fois.
        $links = $links
            ->unique(fn (SocialLink $link) => mb_strtolower(trim((string) $link->platform)))
            ->values();

        return response()->json([
            'success' => true,
            'data' => $links
        ]);
    }

    /**
     * Update social links (Admin).
     */
    public function updateSocialLinks(Request $request)
    {
        $request->validate([
            'links' => 'required|array',
            'links.*.platform' => 'required|string',
            'links.*.url' => 'required|url',
            'links.*.icon' => 'nullable|string',
            'links.*.sort_order' => 'integer',
            'links.*.is_active' => 'boolean',
        ]);

        $profile = Profile::first();
        if (!$profile) {
            return response()->json(['success' => false, 'message' => 'Veuillez créer un profil d\'abord.'], 400);
        }

        // Delete existing links
        $profile->socialLinks()->delete();

        // Crée les nouveaux liens en ignorant les doublons de plateforme
        // (insensible à la casse) : une seule icône par réseau.
        $seen = [];

        foreach ($request->links as $linkData) {
            $key = mb_strtolower(trim((string) ($linkData['platform'] ?? '')));

            if ($key === '' || in_array($key, $seen, true)) {
                continue;
            }

            $seen[] = $key;
            $profile->socialLinks()->create($linkData);
        }

        return response()->json([
            'success' => true,
            'message' => 'Réseaux sociaux mis à jour avec succès.',
            'data' => $profile->load(['socialLinks', 'user'])
        ]);
    }
}
