import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Save, Plus, Trash2, MailCheck, Send, Share2 } from 'lucide-react';
import { usePageMeta } from '@/hooks/use-page-meta';
import { useToast } from '@/hooks/use-toast';
import { gmailService, settingsService } from '@/services/api';
import { ApiError } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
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

interface SettingEntry {
  key: string;
  value: string;
}

export default function SettingsAdminPage() {
  usePageMeta({
    title: 'Paramètres',
    description: 'Modifiez les paramètres de votre site.',
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [settings, setSettings] = useState<SettingEntry[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetTarget, setResetTarget] = useState<string | null>(null);
  const [testEmail, setTestEmail] = useState('');

  const { data: gmailStatus, isLoading: gmailLoading, refetch: refetchGmail } = useQuery({
    queryKey: ['gmail', 'status'],
    queryFn: gmailService.getStatus,
  });

  const gmailTestMutation = useMutation({
    mutationFn: () => gmailService.sendTest(testEmail || undefined),
    onSuccess: (response) => {
      toast({
        title: response.data.sent ? 'E-mail de test envoyé' : 'Envoi impossible',
        description: response.message,
        variant: response.data.sent ? 'default' : 'destructive',
      });
      refetchGmail();
    },
    onError: (error) => {
      toast({
        title: 'Test Gmail impossible',
        description: error instanceof ApiError ? error.message : 'Une erreur est survenue.',
        variant: 'destructive',
      });
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ['settings', 'admin'],
    queryFn: settingsService.getSettings,
  });

  useEffect(() => {
    if (data?.data) {
      const entries = Object.entries(data.data).map(([key, value]) => ({
        key,
        value: String(value),
      }));
      setSettings(entries);
    }
  }, [data]);

  const updateMutation = useMutation({
    mutationFn: settingsService.updateSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      toast({ title: 'Paramètres enregistrés avec succès' });
    },
    onError: () => {
      toast({ title: 'Erreur lors de l\'enregistrement', variant: 'destructive' });
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload: Record<string, string> = {};
      settings.forEach((setting) => {
        payload[setting.key] = setting.value;
      });
      await updateMutation.mutateAsync(payload);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddSetting = () => {
    setSettings([...settings, { key: '', value: '' }]);
  };

  const handleRemoveSetting = (index: number) => {
    setSettings(settings.filter((_, i) => i !== index));
    setResetTarget(null);
  };

  const updateSetting = (index: number, field: 'key' | 'value', val: string) => {
    const updated = [...settings];
    updated[index] = { ...updated[index], [field]: val };
    setSettings(updated);
  };

  const shareEnabled = settings.find((s) => s.key === 'share_buttons_enabled')?.value !== 'false';

  const toggleShare = async (checked: boolean) => {
    setSettings((current) => {
      const exists = current.some((s) => s.key === 'share_buttons_enabled');
      return exists
        ? current.map((s) => s.key === 'share_buttons_enabled' ? { ...s, value: checked ? 'true' : 'false' } : s)
        : [...current, { key: 'share_buttons_enabled', value: checked ? 'true' : 'false' }];
    });
    try {
      await updateMutation.mutateAsync({ share_buttons_enabled: checked ? 'true' : 'false' });
    } catch {
      // Le toast d'erreur est déjà géré par la mutation.
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Paramètres</h1>
          <p className="text-muted-foreground">Modifiez les paramètres de votre site</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" /> Autorisation de partage
          </CardTitle>
          <CardDescription>
            Autorise ou interdit l'affichage des icônes de partage sur les projets, certificats,
            médias, articles et leurs pages de liste.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-4">
            <Checkbox
              checked={shareEnabled}
              disabled={updateMutation.isPending}
              onCheckedChange={(checked) => void toggleShare(checked === true)}
              aria-label="Activer les boutons de partage"
            />
            <span className="text-sm font-medium">
              {shareEnabled ? 'Boutons de partage activés' : 'Boutons de partage désactivés'}
            </span>
          </label>
        </CardContent>
      </Card>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Paramètres du site</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ))}
              </div>
            ) : settings.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                Aucun paramètre disponible
              </p>
            ) : (
              <div className="space-y-4">
                {settings.map((setting, index) => (
                  <div
                    key={`${setting.key}-${index}`}
                    className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start"
                  >
                    <div className="space-y-2">
                      <Label htmlFor={`key-${index}`}>Clé</Label>
                      <Input
                        id={`key-${index}`}
                        value={setting.key}
                        onChange={(e) => updateSetting(index, 'key', e.target.value)}
                        placeholder="ex: site_name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`value-${index}`}>Valeur</Label>
                      <div className="flex gap-2">
                        <Input
                          id={`value-${index}`}
                          value={setting.value}
                          onChange={(e) => updateSetting(index, 'value', e.target.value)}
                          placeholder="Valeur"
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setResetTarget(setting.key)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t">
              <Button type="button" variant="outline" onClick={handleAddSetting}>
                <Plus className="mr-2 h-4 w-4" />
                Ajouter un paramètre
              </Button>
              <Button type="submit" disabled={isSubmitting || updateMutation.isPending}>
                <Save className="mr-2 h-4 w-4" />
                {isSubmitting ? 'Enregistrement...' : 'Enregistrer tout'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MailCheck className="h-5 w-5" /> Notifications Gmail
          </CardTitle>
          <CardDescription>
            Gmail API envoie les notifications de contact, les réponses et les liens de
            réinitialisation. Le mailer Laravel prend le relais si Gmail est indisponible.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {gmailLoading ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <Badge variant={gmailStatus?.data.configured ? 'default' : 'secondary'}>
                  {gmailStatus?.data.configured ? 'Configuré' : 'Non configuré'}
                </Badge>
                <Badge variant={gmailStatus?.data.credentials_valid ? 'default' : 'secondary'}>
                  {gmailStatus?.data.credentials_valid ? 'Jeton OAuth valide' : 'Jeton OAuth invalide'}
                </Badge>
                <Badge variant={gmailStatus?.data.fallback_to_mail ? 'outline' : 'secondary'}>
                  {gmailStatus?.data.fallback_to_mail ? 'Secours actif' : 'Secours désactivé'}
                </Badge>
              </div>

              <p className="text-sm text-muted-foreground">
                Expéditeur : {gmailStatus?.data.from_address || 'non défini'} ·
                Notification à : {gmailStatus?.data.admin_email || 'non défini'}
              </p>

              {!gmailStatus?.data.configured && (
                <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                  Renseignez les variables GMAIL_* dans le fichier .env du backend pour activer
                  l'API Gmail. Sans cela, les e-mails passent par le mailer Laravel configuré.
                </p>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  type="email"
                  value={testEmail}
                  onChange={(event) => setTestEmail(event.target.value)}
                  placeholder="destinataire@exemple.com (optionnel)"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => gmailTestMutation.mutate()}
                  disabled={gmailTestMutation.isPending}
                >
                  <Send className="mr-2 h-4 w-4" />
                  {gmailTestMutation.isPending ? 'Envoi...' : 'Envoyer un test'}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!resetTarget} onOpenChange={() => setResetTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le paramètre</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer le paramètre{' '}
              <strong>{resetTarget}</strong> ? Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (resetTarget) {
                  const index = settings.findIndex((s) => s.key === resetTarget);
                  if (index >= 0) handleRemoveSetting(index);
                }
              }}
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
