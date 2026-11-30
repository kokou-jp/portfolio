import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { mediaService } from '@/services/api';
import type { Media } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Eye } from 'lucide-react';
import { usePageMeta } from '@/hooks/use-page-meta';
import { FileAvatar, detectFileKind } from '@/components/media/FileAvatar';
import Reveal from '@/components/public/Reveal';
import MediaReaderModal from '@/components/public/MediaReaderModal';
import ShareIconButton from '@/components/public/ShareIconButton';
import { publicUrl } from '@/lib/seo';

function getFileTypeCategory(mimeType: string, filename: string, type: string): string {
  const kind = detectFileKind(mimeType, filename, type);
  if (kind === 'image') return 'image';
  if (kind === 'pdf') return 'pdf';
  if (['doc', 'sheet', 'slide', 'text'].includes(kind)) return 'document';
  if (['video', 'audio'].includes(kind)) return kind;
  return 'fichier';
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 octets';
  const units = ['octets', 'Ko', 'Mo', 'Go'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${parseFloat((bytes / Math.pow(1024, i)).toFixed(2))} ${units[i]}`;
}

export default function MediaPage() {
  usePageMeta({
    title: 'Médias',
    description: 'Bibliothèque de médias et fichiers.',
  });

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ['media', 'public'],
    queryFn: () => mediaService.getPublicMedia(),
  });

  const payload = data?.data as unknown as Media[] | { data: Media[] } | undefined;
  const mediaItems: Media[] = useMemo(
    () => (Array.isArray(payload) ? payload : (payload?.data || [])),
    [payload]
  );

  // Un lien partagé avec #media-<id> ouvre directement le bon fichier.
  useEffect(() => {
    const openFromHash = () => {
      const id = window.location.hash.match(/^#media-(.+)$/)?.[1];
      if (!id) return;
      const index = mediaItems.findIndex((item) => item.id === id);
      if (index >= 0) setSelectedIndex(index);
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, [mediaItems]);

  return (
    <div className="py-16">
      <div className="container mx-auto px-4">
        <Reveal className="text-center mb-12">
          <h1 className="bg-gradient-to-br from-foreground via-foreground to-foreground/60 bg-clip-text text-4xl font-bold text-transparent mb-4 sm:text-5xl">
            Médias
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Découvrez la bibliothèque de médias et fichiers partagés.
          </p>
        </Reveal>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <Skeleton className="h-32 w-full mb-3" />
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-3 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : mediaItems.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">Aucun média disponible pour le moment.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {mediaItems.map((item, index) => {
              const fileType = getFileTypeCategory(item.mime_type, item.filename, item.type);
              return (
                <Reveal key={item.id} delay={Math.min(index, 8) * 50}>
                  <Card
                    id={`media-${item.id}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Lire le média ${item.filename}`}
                    onClick={() => setSelectedIndex(index)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedIndex(index);
                      }
                    }}
                    className="lift-on-hover group cursor-pointer overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <CardContent className="p-0">
                      <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-gradient-to-br from-primary/10 via-background to-cyan-500/10">
                        <ShareIconButton
                          url={publicUrl(`/media#media-${item.id}`)}
                          title={item.filename}
                          label={`le média ${item.filename}`}
                          className="absolute right-3 top-3"
                        />
                        <FileAvatar
                          url={item.url}
                          filename={item.filename}
                          mimeType={item.mime_type}
                          type={item.type}
                          className="h-full w-full rounded-none"
                          iconClassName="h-12 w-12"
                        />
                        <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/60 p-2 text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
                          <Eye className="h-4 w-4" />
                        </span>
                      </div>
                      <div className="space-y-2 p-4">
                        <p className="truncate text-sm font-medium" title={item.filename}>
                          {item.filename}
                        </p>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>{formatFileSize(item.file_size)}</span>
                          <Badge variant="outline" className="capitalize">
                            {fileType}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        )}

        <MediaReaderModal
          open={selectedIndex !== null}
          media={selectedIndex !== null ? mediaItems[selectedIndex] : null}
          items={mediaItems}
          index={selectedIndex ?? 0}
          onIndexChange={setSelectedIndex}
          onOpenChange={(open) => {
            if (open) return;
            setSelectedIndex(null);
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }}
        />
      </div>
    </div>
  );
}
