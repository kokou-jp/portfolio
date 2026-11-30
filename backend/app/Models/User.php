<?php

namespace App\Models;

use App\Services\NotificationService;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['name', 'email', 'password', 'role'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, HasApiTokens, HasUuids;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /**
     * Get the profile associated with the user.
     */
    public function profile(): HasOne
    {
        return $this->hasOne(Profile::class);
    }

    /**
     * Envoi du lien de réinitialisation via le service de notifications
     * (Gmail API en priorité, mailer Laravel en secours).
     */
    public function sendPasswordResetNotification($token): void
    {
        $url = rtrim((string) config('portfolio.frontend_url'), '/')
            . '/reset-password?' . http_build_query([
                'token' => $token,
                'email' => $this->email,
            ]);

        app(NotificationService::class)->send(
            $this->email,
            'Réinitialisation de votre mot de passe',
            "Bonjour {$this->name},\n\n"
            . "Veuillez utiliser le lien ci-dessous pour réinitialiser votre mot de passe :\n"
            . $url . "\n\n"
            . "Ce lien expire dans 60 minutes. Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.\n",
            config('mail.from.address')
        );
    }
}
