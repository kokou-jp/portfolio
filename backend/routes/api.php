<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\PageViewController;
use App\Http\Controllers\SitemapController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\TimelineController;
use App\Http\Controllers\CvController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\GmailController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\SettingController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// ==========================================
// PUBLIC ROUTES
// ==========================================

// Page View Tracking
Route::post('/page-views', [PageViewController::class, 'store'])->middleware('throttle:10,1');

// Sitemap & Robots
Route::get('/sitemap.xml', [SitemapController::class, 'sitemap']);
Route::get('/robots.txt', [SitemapController::class, 'robots']);

// Auth
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:3,1');
Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:5,1');

// Le profil, le CV et les stats sont modifiés depuis l'admin : on les laisse
// hors du cache HTTP pour que les changements (photos, CV) soient visibles
// immédiatement. React Query garde déjà ces réponses 5 min en mémoire.
Route::get('/profile', [ProfileController::class, 'show']);
Route::get('/social-links', [ProfileController::class, 'socialLinks']);
Route::get('/cv', [CvController::class, 'show']);
Route::get('/settings/stats', [SettingController::class, 'publicStats']);
Route::get('/media', [MediaController::class, 'publicIndex']);

// Collections peu changeantes : cache navigateur court (1 min) partagé entre
// les visites, avec revalidation en arrière-plan.
Route::middleware('cache.public:60,300')->group(function () {
    // Projects
    Route::get('/projects', [ProjectController::class, 'index']);
    Route::get('/categories', [ProjectController::class, 'categories']);

    // Skills, Experiences, Educations, Certifications
    Route::get('/skills', [TimelineController::class, 'skills']);
    Route::get('/experiences', [TimelineController::class, 'experiences']);
    Route::get('/educations', [TimelineController::class, 'educations']);
    Route::get('/certifications', [TimelineController::class, 'certifications']);

    // Blog (listes uniquement : le détail par slug reste hors cache)
    Route::get('/posts', [PostController::class, 'index']);
    Route::get('/post-categories', [PostController::class, 'categories']);
});

// Détails : pas de cache (compteurs de vues / téléchargements).
Route::get('/projects/{slug}', [ProjectController::class, 'show']);
Route::get('/educations/{id}', [TimelineController::class, 'showEducation']);
Route::get('/certifications/{id}', [TimelineController::class, 'showCertification']);
Route::get('/media/{id}', [MediaController::class, 'publicShow']);
Route::get('/cv/download', [CvController::class, 'download']);
Route::get('/posts/{slug}', [PostController::class, 'show']);

// Contact
Route::post('/contact', [ContactController::class, 'store'])->middleware('throttle:5,1');

// ============================================
// PROTECTED AUTH ROUTES
// ============================================
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);

    // ==========================================
    // ADMIN ROUTES
    // ==========================================
    Route::prefix('klouviAdmin')->middleware('role:ADMIN,EDITOR')->group(function () {

        // Recherche globale et notifications
        Route::get('/search', [SearchController::class, 'index'])->middleware('throttle:60,1');
        Route::get('/notifications', [NotificationController::class, 'index']);

        // Dashboard Stats
        Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
        Route::get('/dashboard/visits', [DashboardController::class, 'visits']);
        Route::get('/dashboard/popular-projects', [DashboardController::class, 'popularProjects']);
        Route::get('/dashboard/popular-posts', [DashboardController::class, 'popularPosts']);

        // Profile
        Route::get('/profile', [ProfileController::class, 'adminShow']);
        Route::put('/profile', [ProfileController::class, 'update']);
        // Upload + sauvegarde atomiques des photos de profil.
        Route::post('/profile/photo', [ProfileController::class, 'uploadPhoto']);
        Route::post('/profile/photo-url', [ProfileController::class, 'updatePhotoUrl']);
        Route::get('/profile/social-links', [ProfileController::class, 'socialLinks']);
        Route::put('/profile/social-links', [ProfileController::class, 'updateSocialLinks']);

        // Projects CRUD
        Route::get('/projects', [ProjectController::class, 'adminIndex']);
        Route::post('/projects', [ProjectController::class, 'store']);
        Route::get('/projects/{id}/edit', [ProjectController::class, 'edit']);
        Route::put('/projects/{id}', [ProjectController::class, 'update']);
        Route::delete('/projects/{id}', [ProjectController::class, 'destroy']);

        // Skills CRUD
        Route::get('/skills/{id}', [TimelineController::class, 'showSkill']);
        Route::post('/skills', [TimelineController::class, 'storeSkill']);
        Route::put('/skills/{id}', [TimelineController::class, 'updateSkill']);
        Route::delete('/skills/{id}', [TimelineController::class, 'destroySkill']);

        // Experiences CRUD
        Route::get('/experiences/{id}', [TimelineController::class, 'showExperience']);
        Route::post('/experiences', [TimelineController::class, 'storeExperience']);
        Route::put('/experiences/{id}', [TimelineController::class, 'updateExperience']);
        Route::delete('/experiences/{id}', [TimelineController::class, 'destroyExperience']);

        // Educations CRUD
        Route::get('/educations/{id}', [TimelineController::class, 'showEducation']);
        Route::post('/educations', [TimelineController::class, 'storeEducation']);
        Route::put('/educations/{id}', [TimelineController::class, 'updateEducation']);
        Route::delete('/educations/{id}', [TimelineController::class, 'destroyEducation']);

        // Certifications CRUD
        Route::get('/certifications/{id}', [TimelineController::class, 'showCertification']);
        Route::post('/certifications', [TimelineController::class, 'storeCertification']);
        Route::put('/certifications/{id}', [TimelineController::class, 'updateCertification']);
        Route::delete('/certifications/{id}', [TimelineController::class, 'destroyCertification']);

        // Posts CRUD
        Route::get('/posts', [PostController::class, 'adminIndex']);
        Route::post('/posts', [PostController::class, 'store']);
        Route::get('/posts/{id}/edit', [PostController::class, 'edit']);
        Route::put('/posts/{id}', [PostController::class, 'update']);
        Route::delete('/posts/{id}', [PostController::class, 'destroy']);

        // Messages
        Route::get('/messages', [ContactController::class, 'index']);
        Route::get('/messages/unread-count', [ContactController::class, 'unreadCount']);
        Route::put('/messages/{id}/read', [ContactController::class, 'toggleRead']);
        Route::put('/messages/{id}/unread', [ContactController::class, 'markUnread']);
        Route::post('/messages/{id}/reply', [ContactController::class, 'reply'])->middleware('throttle:10,1');
        Route::get('/messages/{id}', [ContactController::class, 'show']);
        Route::delete('/messages/{id}', [ContactController::class, 'destroy']);

        // Gmail API / notifications
        Route::get('/gmail/status', [GmailController::class, 'status']);
        Route::post('/gmail/test', [GmailController::class, 'test'])->middleware('throttle:5,1');

        // Media
        Route::get('/media', [MediaController::class, 'index']);
        Route::post('/media', [MediaController::class, 'store']);
        Route::delete('/media/{id}', [MediaController::class, 'destroy']);

        // CV Management
        Route::get('/cv', [CvController::class, 'adminIndex']);
        Route::post('/cv/upload', [CvController::class, 'upload']);
        Route::put('/cv/{id}', [CvController::class, 'update']);
        Route::delete('/cv/{id}', [CvController::class, 'destroy']);
        Route::post('/cv/{id}/activate', [CvController::class, 'activate']);

        // Settings (ADMIN only)
        Route::middleware('role:ADMIN')->group(function () {
            Route::get('/settings', [SettingController::class, 'index']);
            Route::put('/settings', [SettingController::class, 'update']);
        });
    });
});

