import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, ExternalLink, FileText } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileAvatar, detectFileKind } from '@/components/media/FileAvatar';
import DocxPreview from '@/components/media/DocxPreview';
import ShareIconButton from '@/components/public/ShareIconButton';
import { publicUrl } from '@/lib/seo';
import type { Media } from '@/types';

/** Shape minimale acceptée par la lectrice : médias, mais aussi CV. */
export type ReaderMedia = Pick<Media, 'url' | 'filename' | 'mime_type' | 'created_at'> &
  Partial<Pick<Media, 'id' | 'path' | 'file_size' | 'type' | 'updated_at'>>;

interface MediaReaderModalProps {
  open: boolean;
  media: ReaderMedia | null;
  items?: ReaderMedia[];
  index?: number;
  onIndexChange?: (index: number) => void;
  onOpenChange: (open: boolean) => void;
}

function formatFileSize(bytes?: number): string {
  if (!bytes) return '';
  const units = ['octets', 'Ko', 'Mo', 'Go'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${parseFloat((bytes / Math.pow(1024, i)).toFixed(2))} ${units[i]}`;
}

export default function MediaReaderModal({
  open,
  media,
  items = [],
  index = 0,
  onIndexChange,
  onOpenChange,
}: MediaReaderModalProps) {
  const canNavigate = items.length > 1 && !!onIndexChange;
  const go = (direction: -1 | 1) => {
    if (!canNavigate) return;
    const next = (index + direction + items.length) % items.length;
    onIndexChange!(next);
  };

  useEffect(() => {
    if (!open || !canNavigate || !onIndexChange) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const direction = event.key === 'ArrowLeft' ? -1 : 1;
      onIndexChange((index + direction + items.length) % items.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, index, items.length, canNavigate, onIndexChange]);

  if (!media) return null;

  const kind = detectFileKind(media.mime_type, media.filename, media.type);
  const isDocx = /\.docx(\?|$)/i.test(media.filename) || media.mime_type.includes('wordprocessingml.document');
  const previewLabel = {
    image: 'Image',
    pdf: 'Document PDF',
    doc: 'Document Word',
    sheet: 'Feuille de calcul',
    slide: 'Présentation',
    video: 'Vidéo',
    audio: 'Audio',
    archive: 'Archive',
    text: 'Texte',
    file: 'Fichier',
  }[kind] || 'Fichier';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        overlayClassName="overlay-in bg-slate-950/75 backdrop-blur-md"
        className="modal-in flex h-[90vh] max-w-6xl w-[95vw] flex-col gap-0 overflow-hidden rounded-2xl border-primary/20 bg-background p-0 shadow-2xl [&>button]:text-white [&>button]:opacity-90 [&>button]:hover:bg-white/20"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b bg-gradient-to-r from-primary/10 via-background to-cyan-500/10 px-4 py-3 sm:px-6">
          <DialogHeader className="min-w-0 text-left">
            <DialogTitle className="truncate text-base sm:text-lg">{media.filename}</DialogTitle>
            <DialogDescription className="truncate text-xs">
              {[previewLabel, formatFileSize(media.file_size)].filter(Boolean).join(' · ')}
            </DialogDescription>
          </DialogHeader>

          <div className="flex shrink-0 items-center gap-2">
            <ShareIconButton
              url={media.id ? publicUrl(`/media#media-${media.id}`) : undefined}
              title={media.filename}
              label={`le média ${media.filename}`}
              alwaysVisible
              className="bg-primary/10 text-foreground hover:bg-primary/20"
            />
            {canNavigate && (
              <>
                <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => go(-1)} aria-label="Média précédent">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="hidden text-xs text-muted-foreground sm:inline">{index + 1}/{items.length}</span>
                <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => go(1)} aria-label="Média suivant">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </>
            )}
            <Button size="sm" variant="outline" asChild className="hidden sm:inline-flex">
              <a href={media.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-2 h-3.5 w-3.5" />
                Ouvrir
              </a>
            </Button>
            <Button size="sm" asChild>
              <a href={media.url} download target="_blank" rel="noopener noreferrer">
                <Download className="mr-2 h-3.5 w-3.5" />
                Télécharger
              </a>
            </Button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col bg-muted/30">
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-3 sm:p-6">
            {kind === 'image' && (
              <img
                src={media.url}
                alt={media.filename}
                className="max-h-full max-w-full rounded-xl object-contain shadow-xl"
              />
            )}
            {kind === 'pdf' && (
              <iframe
                title={media.filename}
                src={media.url}
                className="h-full w-full rounded-xl bg-white shadow-lg"
              />
            )}
            {isDocx && <DocxPreview url={media.url} filename={media.filename} />}
            {kind === 'video' && (
              <video controls src={media.url} className="max-h-full max-w-full rounded-xl shadow-xl" />
            )}
            {kind === 'audio' && (
              <div className="w-full max-w-2xl rounded-2xl border bg-card p-6 shadow-xl">
                <div className="mb-4 flex items-center gap-3">
                  <span className="rounded-xl bg-primary/10 p-3 text-primary"><FileText className="h-6 w-6" /></span>
                  <p className="truncate font-medium">{media.filename}</p>
                </div>
                <audio controls src={media.url} className="w-full" />
              </div>
            )}
            {!isDocx && !['image', 'pdf', 'video', 'audio'].includes(kind) && (
              <div className="max-w-lg space-y-5 rounded-2xl border bg-card p-8 text-center shadow-xl">
                <div className="mx-auto h-28 w-28 overflow-hidden rounded-xl">
                  <FileAvatar
                    url={media.url}
                    filename={media.filename}
                    mimeType={media.mime_type}
                    type={media.type}
                    className="h-full w-full"
                    iconClassName="h-10 w-10"
                  />
                </div>
                <div className="space-y-1">
                  <p className="break-all font-semibold">{media.filename}</p>
                  <p className="text-sm text-muted-foreground">
                    Aperçu intégré indisponible pour ce format.
                  </p>
                </div>
                <Button asChild>
                  <a href={media.url} download target="_blank" rel="noopener noreferrer">
                    <Download className="mr-2 h-4 w-4" />
                    Télécharger le fichier
                  </a>
                </Button>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 border-t bg-background/80 px-4 py-2 text-xs text-muted-foreground backdrop-blur sm:px-6">
            <Badge variant="outline" className="capitalize">{previewLabel}</Badge>
            <span>{canNavigate ? `${index + 1} sur ${items.length}` : 'Fichier unique'}</span>
            {media.created_at && (
              <span>{new Date(media.created_at).toLocaleDateString('fr-FR')}</span>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
