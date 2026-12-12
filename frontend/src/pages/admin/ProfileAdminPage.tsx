import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Save, Link as LinkIcon, Upload, Images } from 'lucide-react';
import { usePageMeta } from '@/hooks/use-page-meta';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { profileService } from '@/services/api';
import { ApiError } from '@/lib/api';
import MediaPickerDialog from '@/components/admin/MediaPickerDialog';
import type { Media, Profile, SocialLink } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

const emptySocialLink: Omit<SocialLink, 'id' | 'profile_id' | 'sort_order' | 'is_active'> = { platform: '', url: '', icon: null };

/** Message d'erreur lisible (validation Laravel incluse). */
function describeError(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    const details = error.errors ? Object.values(error.errors).flat().join(' ') : '';
    return details || error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

type ProfileForm = {
  name: string;
  title: string;
  bio: string;
  location: string;
  availability_status: string;
  phone: string;
  avatar_url: string;
  about_avatar_url: string;
  long_bio: string;
};

const toForm = (profile: Profile): ProfileForm => ({
  name: profile.user?.name || '',
  title: profile.title || '',
  bio: profile.bio || '',
  location: profile.location || '',
  availability_status: profile.availability_status || '',
  phone: profile.phone || '',
  avatar_url: profile.avatar_url || '',
  about_avatar_url: profile.about_avatar_url || '',
  long_bio: profile.long_bio || '',
});

export default function ProfileAdminPage() {
  usePageMeta({ title: 'Profil', description: 'Modifiez les informations de votre profil.' });
  const { toast } = useToast();
  const { updateUser } = useAuth();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const aboutFileRef = useRef<HTMLInputElement>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingAboutAvatar, setIsUploadingAboutAvatar] = useState(false);
  const [formData, setFormData] = useState<ProfileForm>({ name: '', title: '', bio: '', location: '', availability_status: '', phone: '', avatar_url: '', about_avatar_url: '', long_bio: '' });
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const [newLink, setNewLink] = useState(emptySocialLink);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteLinkTarget, setDeleteLinkTarget] = useState<SocialLink | null>(null);
  const [pickerTarget, setPickerTarget] = useState<'hero' | 'about' | null>(null);

  const { data } = useQuery({ queryKey: ['profile', 'admin'], queryFn: profileService.getAdminProfile });
  const profile = data?.data;

  useEffect(() => {
    if (profile) {
      setFormData(toForm(profile));
      setSocialLinks(profile.social_links || []);
    }
  }, [profile]);

  const updateProfileMutation = useMutation({
    mutationFn: profileService.updateProfile,
    // Le profil public est affiché sur l'accueil : on rafraîchit les deux caches.
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['profile'] }); },
  });
  const updateSocialLinksMutation = useMutation({
    mutationFn: profileService.updateSocialLinks,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['profile'] }); },
  });

  /**
   * Met à jour le formulaire et tous les caches avec le profil renvoyé par
   * l'API (admin + accueil public).
   */
  const syncSavedProfile = (response?: { data?: Profile }) => {
    const saved = response?.data;
    if (saved) {
      setFormData(toForm(saved));
      queryClient.setQueryData(['profile', 'admin'], response);
      // Met à jour immédiatement l'accueil (hero + À propos) sans attendre un refetch.
      queryClient.setQueryData(['profile'], response);
      // Le nom vient de la table users : on rafraîchit aussi l'utilisateur
      // affiché dans la barre latérale admin.
      if (saved.user) updateUser(saved.user);
    }
    queryClient.invalidateQueries({ queryKey: ['profile'] });
    return saved;
  };

  /**
   * Enregistre immédiatement le profil (utilisé par le bouton Enregistrer).
   */
  const saveProfile = async (next: ProfileForm, successTitle: string): Promise<boolean> => {
    if (!next.name.trim() || !next.title.trim() || !next.bio.trim()) {
      toast({
        title: 'Nom, titre et bio obligatoires',
        description: 'Renseignez votre nom, votre titre et la bio courte avant d\'enregistrer.',
        variant: 'destructive',
      });
      return false;
    }

    try {
      const response = await updateProfileMutation.mutateAsync(next);
      syncSavedProfile(response);
      toast({ title: successTitle });
      return true;
    } catch (error) {
      toast({
        title: 'Enregistrement impossible',
        description: describeError(error, 'Réessayez dans un instant.'),
        variant: 'destructive',
      });
      return false;
    }
  };

  /**
   * Upload + sauvegarde atomiques : le backend enregistre le fichier dans un
   * dossier `profile/` dédié ET l'URL sur le profil en une seule requête.
   * Il n'y a donc plus de second appel PUT qui pouvait échouer.
   */
  const handlePhotoUpload = async (target: 'hero' | 'about', file: File) => {
    const setUploading = target === 'hero' ? setIsUploadingAvatar : setIsUploadingAboutAvatar;
    const successTitle = target === 'hero' ? 'Photo du hero enregistrée' : 'Photo À propos enregistrée';

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('target', target);
      const response = await profileService.uploadPhoto(fd);
      syncSavedProfile(response);
      toast({ title: successTitle });
    } catch (e) {
      toast({ title: "Impossible d'importer l'image", description: describeError(e, 'Réessayez.'), variant: 'destructive' });
    } finally {
      setUploading(false);
      if (target === 'hero' && fileRef.current) fileRef.current.value = '';
      if (target === 'about' && aboutFileRef.current) aboutFileRef.current.value = '';
    }
  };

  /** Rattache une image existante de la médiathèque au profil. */
  const handlePickMedia = async (media: Media) => {
    const target = pickerTarget;
    if (!target) return;

    const setUploading = target === 'hero' ? setIsUploadingAvatar : setIsUploadingAboutAvatar;
    const successTitle = target === 'hero' ? 'Photo du hero enregistrée' : 'Photo À propos enregistrée';

    setUploading(true);
    try {
      const response = await profileService.updatePhotoUrl({ url: media.url, target });
      syncSavedProfile(response);
      toast({ title: successTitle });
    } catch (e) {
      toast({ title: "Impossible d'utiliser cette image", description: describeError(e, 'Réessayez.'), variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const ok = await saveProfile(formData, 'Profil mis à jour avec succès');
      if (!ok) return;

      try {
        await updateSocialLinksMutation.mutateAsync(socialLinks.map((link) => ({ id: link.id?.startsWith('temp-') ? undefined : link.id, platform: link.platform, url: link.url, icon: link.icon, is_active: link.is_active, sort_order: link.sort_order } as any)));
        toast({ title: 'Liens sociaux mis à jour avec succès' });
      } catch (error) {
        toast({ title: 'Erreur lors de la mise à jour des liens', description: describeError(error, 'Réessayez.'), variant: 'destructive' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddLink = () => {
    if (!newLink.platform || !newLink.url) return toast({ title: 'Veuillez remplir la plateforme et l\'URL', variant: 'destructive' });
    setSocialLinks([...socialLinks, { id: `temp-${Date.now()}`, profile_id: '', platform: newLink.platform, url: newLink.url, icon: newLink.icon, sort_order: socialLinks.length, is_active: true }]);
    setNewLink(emptySocialLink);
  };

  const initials = (formData.name || 'JP').split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Profil</h1>
        <p className="text-muted-foreground">Modifiez les informations de votre profil</p>
        {profile?.user && (
          <p className="mt-2 text-sm text-muted-foreground">
            Compte : <span className="font-medium text-foreground">{profile.user.name}</span>
            {profile.user.email ? ` · ${profile.user.email}` : ''}
          </p>
        )}
      </div>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-1">
            <Card>
              <CardHeader><CardTitle>Photo du hero</CardTitle></CardHeader>
              <CardContent className="flex flex-col items-center space-y-4">
                <Avatar className="h-32 w-32 ring-4 ring-muted"><AvatarImage src={formData.avatar_url || undefined} alt={formData.title} /><AvatarFallback className="text-2xl">{initials}</AvatarFallback></Avatar>
                <div className="w-full space-y-3">
                  <div className="space-y-2"><Label htmlFor="avatar_url">URL de l'image</Label><Input id="avatar_url" value={formData.avatar_url} onChange={(e) => setFormData({ ...formData, avatar_url: e.target.value })} placeholder="https://..." /></div>
                  <div className="space-y-2">
                    <Label>Importer depuis l'appareil</Label>
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handlePhotoUpload('hero', e.target.files[0])} />
                    <Button type="button" variant="outline" className="w-full" onClick={() => fileRef.current?.click()} disabled={isUploadingAvatar}><Upload className="mr-2 h-4 w-4" />{isUploadingAvatar ? 'Import...' : 'Choisir une image'}</Button>
                    <Button type="button" variant="secondary" className="w-full" onClick={() => setPickerTarget('hero')} disabled={isUploadingAvatar}><Images className="mr-2 h-4 w-4" />Médiathèque</Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Photo À propos</CardTitle></CardHeader>
              <CardContent className="flex flex-col items-center space-y-4">
                <div className="aspect-[4/5] w-40 overflow-hidden rounded-2xl border bg-muted">
                  {formData.about_avatar_url ? (
                    <img src={formData.about_avatar_url} alt="Portrait À propos" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-4xl font-semibold text-muted-foreground">{initials}</div>
                  )}
                </div>
                <div className="w-full space-y-3">
                  <div className="space-y-2"><Label htmlFor="about_avatar_url">URL de l'image</Label><Input id="about_avatar_url" value={formData.about_avatar_url} onChange={(e) => setFormData({ ...formData, about_avatar_url: e.target.value })} placeholder="https://..." /></div>
                  <div className="space-y-2">
                    <Label>Importer depuis l'appareil</Label>
                    <input ref={aboutFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handlePhotoUpload('about', e.target.files[0])} />
                    <Button type="button" variant="outline" className="w-full" onClick={() => aboutFileRef.current?.click()} disabled={isUploadingAboutAvatar}><Upload className="mr-2 h-4 w-4" />{isUploadingAboutAvatar ? 'Import...' : 'Choisir une image'}</Button>
                    <Button type="button" variant="secondary" className="w-full" onClick={() => setPickerTarget('about')} disabled={isUploadingAboutAvatar}><Images className="mr-2 h-4 w-4" />Médiathèque</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Informations générales</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2"><Label htmlFor="name">Nom complet</Label><Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="ex: Jean Paul Klouvi" /><p className="text-xs text-muted-foreground">Ce nom est enregistré dans la table utilisateur et affiché sur tout le site.</p></div>
              <div className="space-y-2"><Label htmlFor="title">Titre</Label><Input id="title" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="ex: Développeur Full-Stack" /></div>
              <div className="space-y-2"><Label htmlFor="bio">Bio courte</Label><Textarea id="bio" value={formData.bio} onChange={(e) => setFormData({ ...formData, bio: e.target.value })} rows={3} /></div>
              <div className="space-y-2"><Label htmlFor="long_bio">Bio longue</Label><Textarea id="long_bio" value={formData.long_bio} onChange={(e) => setFormData({ ...formData, long_bio: e.target.value })} rows={6} /></div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2"><Label htmlFor="location">Localisation</Label><Input id="location" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} /></div>
                <div className="space-y-2"><Label htmlFor="phone">Téléphone</Label><Input id="phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} /></div>
              </div>
              <div className="space-y-2"><Label htmlFor="availability_status">Statut de disponibilité</Label><Input id="availability_status" value={formData.availability_status} onChange={(e) => setFormData({ ...formData, availability_status: e.target.value })} /></div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Liens sociaux</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {socialLinks.length === 0 ? <p className="text-sm text-muted-foreground py-4 text-center">Aucun lien social ajouté</p> : (
              <div className="space-y-3">{socialLinks.map((link) => (
                <div key={link.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div className="flex items-center gap-3"><div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center"><LinkIcon className="h-4 w-4 text-primary" /></div><div><p className="text-sm font-medium capitalize">{link.platform}</p><p className="text-xs text-muted-foreground truncate max-w-xs">{link.url}</p></div></div>
                  <Button type="button" variant="ghost" size="icon" onClick={() => setDeleteLinkTarget(link)}><Trash2 className="h-4 w-4 text-red-600" /></Button>
                </div>
              ))}</div>
            )}
            <Separator />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-2"><Label htmlFor="platform">Plateforme</Label><Input id="platform" value={newLink.platform} onChange={(e) => setNewLink({ ...newLink, platform: e.target.value })} placeholder="ex: github" /></div>
              <div className="space-y-2"><Label htmlFor="url">URL</Label><Input id="url" value={newLink.url} onChange={(e) => setNewLink({ ...newLink, url: e.target.value })} placeholder="https://..." /></div>
              <div className="space-y-2"><Label htmlFor="icon">Icône (optionnel)</Label><Input id="icon" value={newLink.icon || ''} onChange={(e) => setNewLink({ ...newLink, icon: e.target.value })} placeholder="Nom de l'icône" /></div>
            </div>
            <Button type="button" variant="outline" onClick={handleAddLink}><Plus className="mr-2 h-4 w-4" />Ajouter un lien</Button>
          </CardContent>
        </Card>

        <div className="flex justify-end"><Button type="submit" disabled={isSubmitting || updateProfileMutation.isPending || updateSocialLinksMutation.isPending}><Save className="mr-2 h-4 w-4" />{isSubmitting ? 'Enregistrement...' : 'Enregistrer les modifications'}</Button></div>
      </form>

      <AlertDialog open={!!deleteLinkTarget} onOpenChange={() => setDeleteLinkTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Supprimer le lien social</AlertDialogTitle><AlertDialogDescription>Supprimer le lien <strong>{deleteLinkTarget?.platform}</strong> ?</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Annuler</AlertDialogCancel><AlertDialogAction onClick={() => { if (deleteLinkTarget) setSocialLinks(socialLinks.filter((l) => l.id !== deleteLinkTarget.id)); setDeleteLinkTarget(null); }} className="bg-red-600 hover:bg-red-700">Supprimer</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <MediaPickerDialog
        open={pickerTarget !== null}
        onOpenChange={(open) => { if (!open) setPickerTarget(null); }}
        onSelect={handlePickMedia}
      />
    </div>
  );
}
