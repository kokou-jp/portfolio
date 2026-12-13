<?php

namespace App\Http\Controllers;

use App\Models\Message;
use App\Models\MessageReply;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;

class ContactController extends Controller
{
    public function __construct(protected NotificationService $notifications)
    {
    }

    /**
     * Store contact message (Public) and notify the administrator.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'subject' => 'required|string|max:255',
            'message' => 'required|string|min:10',
        ]);

        $message = Message::create($validated);

        $notification = $this->notifications->send(
            (string) config('gmail.admin_email'),
            "[Portfolio Contact] Nouveau message: {$message->subject}",
            "Nouveau message de contact reçu de: {$message->name} ({$message->email})\n\n"
            . "Sujet: {$message->subject}\n\n"
            . "Message:\n{$message->message}\n\n"
            . "Ouvrir la conversation : " . rtrim((string) config('portfolio.frontend_url'), '/') . '/klouviAdmin/messages/' . $message->id,
            $message->email
        );

        return response()->json([
            'success' => true,
            'message' => 'Votre message a bien été envoyé !',
            'data' => $message,
            'notification_sent' => $notification['sent'],
        ], 201);
    }

    /**
     * Reply to a contact message through Gmail API (Admin).
     */
    public function reply(Request $request, string $id)
    {
        $validated = $request->validate([
            'body' => 'required|string|min:1|max:5000',
        ]);

        $message = Message::findOrFail($id);

        $body = $validated['body'] . "\n\n"
            . "---- Message original ----\n"
            . "De : {$message->name} <{$message->email}>\n"
            . "Sujet : {$message->subject}\n"
            . $message->message;

        $notification = $this->notifications->send(
            $message->email,
            'Re: ' . $message->subject,
            $body,
            (string) config('gmail.from_address')
        );

        if (! $notification['sent']) {
            return response()->json([
                'success' => false,
                'message' => 'Le message n\'a pas pu être envoyé. Vérifiez la configuration Gmail.',
                'error' => $notification['error'],
            ], 502);
        }

        $reply = MessageReply::create([
            'message_id' => $message->id,
            'user_id' => auth()->id(),
            'body' => $validated['body'],
            'channel' => $notification['channel'],
            'provider_message_id' => $notification['message_id'],
        ]);

        if (! $message->is_read) {
            $message->update(['is_read' => true]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Réponse envoyée avec succès.',
            'data' => $reply,
        ], 201);
    }

    /**
     * List all messages (Admin).
     */
    public function index(Request $request)
    {
        // PostgreSQL n'accepte pas un alias SELECT dans une expression ORDER BY :
        // on répète donc la sous-requête pour le tri (compatible SQLite/PostgreSQL).
        $lastReplyAt = '(select max("message_replies"."created_at") from "message_replies" where "messages"."id" = "message_replies"."message_id")';
        $hasReplies = Schema::hasTable('message_replies');

        $query = Message::query();

        if ($hasReplies) {
            $query->selectRaw('"messages".*, ' . $lastReplyAt . ' as replies_max_created_at')
                ->with('replies');
        }

        if ($request->has('status')) {
            $status = $request->input('status'); // read, unread
            if ($status === 'read') {
                $query->where('is_read', true);
            } elseif ($status === 'unread') {
                $query->where('is_read', false);
            }
        }

        $search = trim((string) $request->input('q', ''));
        if ($search !== '') {
            $needle = '%' . mb_strtolower($search) . '%';
            $query->where(function ($group) use ($needle) {
                foreach (['name', 'email', 'subject', 'message'] as $column) {
                    $group->orWhereRaw('LOWER("' . $column . '") LIKE ?', [$needle]);
                }
                $group->orWhereHas('replies', function ($replies) use ($needle) {
                    $replies->whereRaw('LOWER("body") LIKE ?', [$needle]);
                });
            });
        }

        // Les conversations avec une réponse récente remontent en tête.
        $query->orderByRaw(
            $hasReplies
                ? 'COALESCE(' . $lastReplyAt . ', "messages"."created_at") DESC'
                : '"messages"."created_at" DESC'
        );

        $messages = $query->paginate(min(max((int) $request->input('per_page', 20), 1), 100));

        $unreadCount = Message::where('is_read', false)->count();

        return response()->json([
            'success' => true,
            'unread_count' => $unreadCount,
            'data' => $messages
        ]);
    }

    /**
     * Get unread messages count (Admin).
     */
    public function unreadCount()
    {
        return response()->json([
            'success' => true,
            'data' => [
                'unread_count' => Message::where('is_read', false)->count()
            ]
        ]);
    }

    /**
     * Mark message as read (Admin).
     */
    public function toggleRead(string $id)
    {
        $message = Message::findOrFail($id);

        if (! $message->is_read) {
            $message->update(['is_read' => true]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Message marqué comme lu.',
            'data' => $message
        ]);
    }

    /**
     * Mark message as unread (Admin).
     */
    public function markUnread(string $id)
    {
        $message = Message::findOrFail($id);
        $message->update(['is_read' => false]);

        return response()->json([
            'success' => true,
            'message' => 'Message marqué comme non lu.',
            'data' => $message
        ]);
    }

    /**
     * Get a single message with its replies (Admin).
     */
    public function show(string $id)
    {
        return response()->json([
            'success' => true,
            'data' => Message::with('replies')->findOrFail($id)
        ]);
    }

    /**
     * Remove the specified message (Admin).
     */
    public function destroy(string $id)
    {
        Message::findOrFail($id)->delete();

        return response()->json([
            'success' => true,
            'message' => 'Message supprimé avec succès.'
        ]);
    }
}
