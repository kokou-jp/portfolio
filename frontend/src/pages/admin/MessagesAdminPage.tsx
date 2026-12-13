import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCheck,
  Circle,
  Loader2,
  Mail,
  MailOpen,
  RotateCcw,
  Search,
  Send,
  Trash2,
  UserRound,
} from 'lucide-react';
import { usePageMeta } from '@/hooks/use-page-meta';
import { useToast } from '@/hooks/use-toast';
import { contactService } from '@/services/api';
import { ApiError } from '@/lib/api';
import type { Message } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

type Filter = 'all' | 'unread' | 'read';

const fmtDate = (value: string) =>
  new Date(value).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

const fmtTime = (value: string) =>
  new Date(value).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

const sameDay = (a: string, b: string) =>
  new Date(a).toDateString() === new Date(b).toDateString();

export default function MessagesAdminPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [draft, setDraft] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Message | null>(null);
  const markedRef = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  usePageMeta({
    title: 'Messagerie',
    description: 'Conversations et réponses par e-mail via Gmail.',
  });

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const listQuery = useQuery({
    queryKey: ['messages', { search, filter }],
    queryFn: () =>
      contactService.getMessages({
        q: search || undefined,
        status: filter === 'all' ? undefined : filter,
        per_page: 50,
      }),
  });

  const messages: Message[] = listQuery.data?.data?.data ?? [];
  const unreadCount = listQuery.data?.unread_count ?? 0;

  const conversationQuery = useQuery({
    queryKey: ['message', id],
    queryFn: () => contactService.getMessage(id!),
    enabled: !!id,
  });
  const conversation = conversationQuery.data?.data;

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ['messages'] });
    qc.invalidateQueries({ queryKey: ['message', id] });
    qc.invalidateQueries({ queryKey: ['notifications'] });
  };

  const markRead = useMutation({
    mutationFn: (messageId: string) => contactService.toggleRead(messageId),
    onSuccess: invalidateAll,
    onError: () => {
      markedRef.current = null;
    },
  });

  // Un seul marquage à l'ouverture : la conversation reste affichée même si
  // le filtre "Non lus" la masque ensuite (pas de cascade).
  useEffect(() => {
    if (!conversation || conversation.is_read) return;
    if (markedRef.current === conversation.id || markRead.isPending) return;

    markedRef.current = conversation.id;
    markRead.mutate(conversation.id);
  }, [conversation, markRead]);

  const markUnread = useMutation({
    mutationFn: () => contactService.markUnread(id!),
    onSuccess: () => {
      markedRef.current = null;
      setDraft('');
      navigate('/klouviAdmin/messages');
      invalidateAll();
      toast({ title: 'Message marqué comme non lu.' });
    },
    onError: () => toast({ title: 'Action impossible.', variant: 'destructive' }),
  });

  const replyMutation = useMutation({
    mutationFn: (body: string) => contactService.reply(id!, body),
    onSuccess: () => {
      setDraft('');
      invalidateAll();
      toast({ title: 'Réponse envoyée par e-mail.' });
    },
    onError: (error) => {
      toast({
        title: "La réponse n'a pas pu être envoyée",
        description:
          error instanceof ApiError
            ? error.message
            : 'Vérifiez la configuration Gmail dans les paramètres.',
        variant: 'destructive',
      });
    },
  });

  const del = useMutation({
    mutationFn: (messageId: string) => contactService.deleteMessage(messageId),
    onSuccess: () => {
      toast({ title: 'Conversation supprimée.' });
      setDeleteTarget(null);
      navigate('/klouviAdmin/messages');
      invalidateAll();
    },
    onError: () => toast({ title: 'Suppression impossible.', variant: 'destructive' }),
  });

  const timeline = useMemo(() => {
    if (!conversation) return [];
    const items = [
      {
        kind: 'incoming' as const,
        key: conversation.id,
        at: conversation.created_at,
        body: conversation.message,
        label: conversation.name,
        detail: conversation.subject,
        channel: null,
      },
      ...(conversation.replies ?? []).map((reply) => ({
        kind: 'outgoing' as const,
        key: reply.id,
        at: reply.created_at,
        body: reply.body,
        label: reply.channel === 'gmail' ? 'Envoyé via Gmail' : 'Envoyé par e-mail',
        detail: reply.provider_message_id ?? '',
        channel: reply.channel,
      })),
    ];
    return items.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  }, [conversation]);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [timeline.length, id]);

  const sendReply = () => {
    const body = draft.trim();
    if (!body || !id || replyMutation.isPending) return;
    replyMutation.mutate(body);
  };

  return (
    <div className="space-y-4 h-[calc(100vh-9rem)] min-h-[560px] flex flex-col">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Messagerie</h1>
          <p className="text-sm text-muted-foreground">
            {unreadCount} message{unreadCount > 1 ? 's' : ''} non lu
            {unreadCount > 1 ? 's' : ''} · réponses envoyées par e-mail
          </p>
        </div>
        <div className="flex gap-1">
          {(['all', 'unread', 'read'] as const).map((value) => (
            <Button
              key={value}
              size="sm"
              variant={filter === value ? 'default' : 'outline'}
              onClick={() => setFilter(value)}
            >
              {value === 'all' ? 'Tous' : value === 'unread' ? 'Non lus' : 'Lus'}
            </Button>
          ))}
        </div>
      </div>

      <Card className="flex-1 min-h-0 overflow-hidden">
        <div className="h-full grid grid-cols-1 md:grid-cols-[340px_1fr]">
          {/* Liste des conversations */}
          <div
            className={cn(
              'flex flex-col min-h-0 border-r bg-muted/20',
              id && 'hidden md:flex'
            )}
          >
            <div className="p-3 border-b bg-background">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Rechercher une conversation..."
                  className="pl-9"
                  aria-label="Rechercher une conversation"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {listQuery.isLoading ? (
                <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Chargement...
                </div>
              ) : listQuery.isError ? (
                <p className="p-6 text-center text-sm text-destructive">
                  Impossible de charger les conversations.
                </p>
              ) : messages.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  Aucune conversation trouvée.
                </p>
              ) : (
                messages.map((message) => {
                  const lastActivity = message.replies_max_created_at || message.created_at;
                  return (
                    <button
                      key={message.id}
                      type="button"
                      onClick={() => navigate(`/klouviAdmin/messages/${message.id}`)}
                      className={cn(
                        'flex w-full gap-3 border-b p-3 text-left transition-colors hover:bg-accent/60',
                        id === message.id && 'bg-accent'
                      )}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                        {message.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={cn(
                              'truncate',
                              !message.is_read ? 'font-semibold' : 'font-medium'
                            )}
                          >
                            {message.name}
                          </p>
                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            {fmtDate(lastActivity)}
                          </span>
                        </div>
                        <p className="truncate text-sm">{message.subject}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {message.message}
                        </p>
                      </div>
                      <div className="shrink-0 pt-1">
                        {message.is_read ? (
                          <CheckCheck className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <Circle className="h-3 w-3 fill-primary text-primary" />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Discussion */}
          <div
            className={cn(
              'flex min-h-0 flex-col bg-[#efeae2] dark:bg-muted/10',
              !id && 'hidden md:flex'
            )}
          >
            {!id ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-muted-foreground">
                <MessageSquareIcon />
                <p className="text-sm">Sélectionnez une conversation pour discuter.</p>
              </div>
            ) : conversationQuery.isLoading ? (
              <div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Chargement de la conversation...
              </div>
            ) : conversationQuery.isError || !conversation ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                <p className="text-sm text-destructive">
                  Cette conversation est introuvable.
                </p>
                <Button variant="outline" onClick={() => navigate('/klouviAdmin/messages')}>
                  Retour aux conversations
                </Button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 border-b bg-background px-4 py-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="md:hidden"
                    onClick={() => navigate('/klouviAdmin/messages')}
                    aria-label="Retour aux conversations"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </Button>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                    {conversation.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{conversation.name}</p>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                      <span className="truncate">{conversation.subject}</span>
                      <span>·</span>
                      <a href={`mailto:${conversation.email}`} className="truncate text-primary hover:underline">
                        {conversation.email}
                      </a>
                    </div>
                  </div>
                  <Badge variant={conversation.is_read ? 'secondary' : 'default'}>
                    {conversation.is_read ? 'Lu' : 'Non lu'}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Marquer comme non lu"
                    aria-label="Marquer comme non lu"
                    disabled={markUnread.isPending}
                    onClick={() => markUnread.mutate()}
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Supprimer la conversation"
                    aria-label="Supprimer la conversation"
                    onClick={() => setDeleteTarget(conversation)}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>

                <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6">
                  {timeline.map((item, index) => (
                    <div key={item.key}>
                      {(index === 0 || !sameDay(timeline[index - 1].at, item.at)) && (
                        <div className="my-4 flex justify-center">
                          <span className="rounded-full border bg-background/80 px-3 py-1 text-xs text-muted-foreground">
                            {fmtDate(item.at)}
                          </span>
                        </div>
                      )}
                      <div
                        className={cn(
                          'flex',
                          item.kind === 'outgoing' ? 'justify-end' : 'justify-start'
                        )}
                      >
                        <div
                          className={cn(
                            'max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[70%]',
                            item.kind === 'outgoing'
                              ? 'rounded-br-sm bg-primary text-primary-foreground'
                              : 'rounded-bl-sm border bg-background'
                          )}
                        >
                          {item.kind === 'incoming' && (
                            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">
                              {item.detail}
                            </p>
                          )}
                          <p className="whitespace-pre-wrap text-sm leading-relaxed">
                            {item.body}
                          </p>
                          <div
                            className={cn(
                              'mt-2 flex items-center justify-end gap-1 text-[11px]',
                              item.kind === 'outgoing'
                                ? 'text-primary-foreground/80'
                                : 'text-muted-foreground'
                            )}
                          >
                            <span>{fmtTime(item.at)}</span>
                            {item.kind === 'outgoing' &&
                              (item.channel === 'gmail' ? (
                                <CheckCheck className="h-3.5 w-3.5" />
                              ) : (
                                <Mail className="h-3.5 w-3.5" />
                              ))}
                          </div>
                        </div>
                      </div>
                      {item.kind === 'incoming' && (
                        <p className="mt-2 flex items-center gap-2 pl-1 text-xs text-muted-foreground">
                          <UserRound className="h-3.5 w-3.5" />
                          {item.label}
                          <Mail className="ml-2 h-3.5 w-3.5" />
                          <a href={`mailto:${conversation.email}`} className="text-primary hover:underline">
                            {conversation.email}
                          </a>
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <div className="border-t bg-background p-3 sm:p-4">
                  <div className="flex items-end gap-2">
                    <Textarea
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.shiftKey) {
                          event.preventDefault();
                          sendReply();
                        }
                      }}
                      placeholder="Écrivez votre réponse... (Entrée pour envoyer)"
                      rows={2}
                      maxLength={5000}
                      className="resize-none"
                      aria-label="Votre réponse"
                    />
                    <Button
                      onClick={sendReply}
                      disabled={!draft.trim() || replyMutation.isPending}
                      className="shrink-0"
                      aria-label="Envoyer la réponse"
                    >
                      {replyMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MailOpen className="h-3.5 w-3.5" />
                    La réponse est envoyée à {conversation.email} via Gmail API.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </Card>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer la conversation</AlertDialogTitle>
            <AlertDialogDescription>
              Supprimer la conversation de <strong>{deleteTarget?.name}</strong> et toutes ses
              réponses ? Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && del.mutate(deleteTarget.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function MessageSquareIcon() {
  return (
    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
      <Mail className="h-7 w-7 text-primary" />
    </div>
  );
}
