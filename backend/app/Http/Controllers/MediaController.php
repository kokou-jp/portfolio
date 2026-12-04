<?php

namespace App\Http\Controllers;

use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MediaController extends Controller
{
    /** Types de fichiers autorisés dans la médiathèque. */
    private const ALLOWED_MIMES = 'jpg,jpeg,png,gif,webp,pdf,doc,docx,xls,xlsx,txt';

    /**
     * List media library files (Public).
     */
    public function publicIndex(Request $request)
    {
        $query = Media::query();

        if ($request->has('type')) {
            $query->where('type', $request->input('type'));
        }

        $media = $query->orderBy('created_at', 'desc')
            ->paginate($request->input('per_page', 18));

        return response()->json([
            'success' => true,
            'data' => $media
        ]);
    }

    /**
     * Get a single media file (Public).
     */
    public function publicShow(string $id)
    {
        return response()->json([
            'success' => true,
            'data' => Media::findOrFail($id)
        ]);
    }

    /**
     * List media library files (Admin).
     */
    public function index(Request $request)
    {
        $query = Media::query();

        if ($request->has('type')) {
            $query->where('type', $request->input('type')); // image, pdf, document, other
        }

        if ($request->has('search')) {
            $query->where('filename', 'like', "%{$request->input('search')}%");
        }

        $media = $query->orderBy('created_at', 'desc')
            ->paginate($request->input('per_page', 18));

        return response()->json([
            'success' => true,
            'data' => $media
        ]);
    }

    /**
     * Upload a general media file (Admin).
     */
    public function store(Request $request)
    {
        $request->validate([
            'file' => 'required|file|max:10240|mimes:' . self::ALLOWED_MIMES,
            'type' => 'nullable|string|in:image,pdf,document,other'
        ]);

        $file = $request->file('file');

        if (! $file->isValid()) {
            return response()->json([
                'success' => false,
                'message' => 'Fichier de téléchargement invalide.'
            ], 400);
        }

        // getMimeType() est détecté côté serveur (getClientMimeType() est contrôlé par le client).
        $mime = $file->getMimeType();

        $type = $request->input('type');
        if (! $type) {
            $type = match (true) {
                str_starts_with($mime, 'image/') => 'image',
                $mime === 'application/pdf' => 'pdf',
                str_contains($mime, 'word') || str_contains($mime, 'excel') || str_contains($mime, 'spreadsheet') => 'document',
                default => 'other',
            };
        }

        $path = $file->store('media', 'public');

        if ($path === false) {
            return response()->json([
                'success' => false,
                'message' => "L'enregistrement du fichier a échoué. Vérifiez la configuration du stockage (S3/Supabase).",
            ], 500);
        }

        $media = Media::create([
            'filename' => $file->getClientOriginalName(),
            'path' => $path,
            'url' => Storage::disk('public')->url($path),
            'mime_type' => $mime,
            'file_size' => $file->getSize(),
            'type' => $type
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Fichier téléchargé avec succès.',
            'data' => $media
        ], 201);
    }

    /**
     * Delete a media file (Admin).
     */
    public function destroy(string $id)
    {
        $media = Media::findOrFail($id);

        if (Storage::disk('public')->exists($media->path)) {
            Storage::disk('public')->delete($media->path);
        }

        $media->delete();

        return response()->json([
            'success' => true,
            'message' => 'Fichier supprimé avec succès.'
        ]);
    }
}
