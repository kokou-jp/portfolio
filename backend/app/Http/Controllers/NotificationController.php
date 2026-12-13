<?php

namespace App\Http\Controllers;

use App\Models\Message;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    /**
     * Notifications de l'administration : messages récents (non lus en priorité).
     */
    public function index(Request $request)
    {
        $limit = min(max((int) $request->input('limit', 8), 1), 30);

        $unreadCount = Message::where('is_read', false)->count();

        $messages = Message::query()
            ->orderByRaw('is_read ASC, created_at DESC')
            ->limit($limit)
            ->get([
                'id',
                'name',
                'email',
                'subject',
                'message',
                'is_read',
                'created_at',
            ])
            ->map(fn (Message $message) => [
                'id' => (string) $message->id,
                'type' => 'message',
                'title' => $message->is_read ? 'Message lu' : 'Nouveau message',
                'name' => $message->name,
                'subject' => $message->subject,
                'preview' => mb_strimwidth(str_replace("\n", ' ', $message->message), 0, 90, '…'),
                'is_read' => (bool) $message->is_read,
                'created_at' => $message->created_at,
                'url' => '/klouviAdmin/messages/' . $message->id,
            ]);

        return response()->json([
            'success' => true,
            'data' => [
                'unread_count' => $unreadCount,
                'items' => $messages,
            ],
        ]);
    }
}
