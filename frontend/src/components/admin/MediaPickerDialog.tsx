import { useQuery } from '@tanstack/react-query';
import { mediaService } from '@/services/api';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Media } from '@/types';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (media: Media) => void;
};

/**
 * Sélecteur d'image dans la médiathèque existante.
 * Permet de réutiliser une photo déjà importée sans la téléverser à nouveau.
 */
export default function MediaPickerDialog({ open, onOpenChange, onSelect }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['media', 'admin'],
    queryFn: mediaService.getMedia,
    enabled: open,
  });

  const images = (data?.data?.data || []).filter(
    (m) => m.type === 'image' || m.mime_type?.startsWith('image/')
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Choisir une image</DialogTitle>
          <DialogDescription>
            Sélectionnez une photo déjà présente dans la médiathèque.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square w-full rounded-lg" />
            ))}
          </div>
        ) : images.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Aucune image dans la médiathèque. Importez d'abord une photo.
          </p>
        ) : (
          <div className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
            {images.map((media) => (
              <button
                key={media.id}
                type="button"
                onClick={() => {
                  onSelect(media);
                  onOpenChange(false);
                }}
                className="group overflow-hidden rounded-lg border bg-muted text-left transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <img
                  src={media.url}
                  alt={media.filename}
                  loading="lazy"
                  className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="block truncate px-2 py-1.5 text-xs text-muted-foreground">
                  {media.filename}
                </span>
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
