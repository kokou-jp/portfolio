import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { timelineService } from '@/services/api';
import type { Certification } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRight, Award, ExternalLink } from 'lucide-react';
import { usePageMeta } from '@/hooks/use-page-meta';
import Reveal from '@/components/public/Reveal';
import CertificateReaderModal from '@/components/public/CertificateReaderModal';
import ShareIconButton from '@/components/public/ShareIconButton';
import { publicUrl } from '@/lib/seo';

export default function CertificationsPage() {
  usePageMeta({
    title: 'Certifications',
    description: 'Découvrez mes certifications et reconnaissances professionnelles.',
  });

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ['certifications', 'public'],
    queryFn: () => timelineService.getCertifications(),
  });

  const certifications: Certification[] = useMemo(() => data?.data || [], [data?.data]);

  const move = (direction: -1 | 1) => {
    setSelectedIndex((current) =>
      current === null || certifications.length === 0
        ? current
        : (current + direction + certifications.length) % certifications.length
    );
  };

  // Un lien partagé avec #certification-<id> ouvre directement la bonne fiche.
  useEffect(() => {
    const openFromHash = () => {
      const id = window.location.hash.match(/^#certification-(.+)$/)?.[1];
      if (!id) return;
      const index = certifications.findIndex((cert) => cert.id === id);
      if (index >= 0) setSelectedIndex(index);
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, [certifications]);

  return (
    <div className="py-16">
      <div className="container mx-auto px-4">
        <Reveal className="text-center mb-12">
          <h1 className="bg-gradient-to-br from-foreground via-foreground to-foreground/60 bg-clip-text text-4xl font-bold text-transparent mb-4 sm:text-5xl">
            Certifications
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Reconnaissances professionnelles et certifications obtenues au cours de ma carrière.
          </p>
        </Reveal>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-0">
                  <Skeleton className="h-48 w-full" />
                  <div className="p-6 space-y-3">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : certifications.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">Aucune certification pour le moment.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certifications.map((cert, index) => (
              <Reveal key={cert.id} delay={Math.min(index, 6) * 60}>
                <Card
                  id={`certification-${cert.id}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Lire la certification ${cert.name}`}
                  onClick={() => setSelectedIndex(index)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedIndex(index);
                    }
                  }}
                  className="lift-on-hover group flex h-full cursor-pointer flex-col overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-gradient-to-br from-primary/10 via-background to-cyan-500/10">
                    <ShareIconButton
                      url={publicUrl(`/certifications#certification-${cert.id}`)}
                      title={cert.name}
                      label={`la certification ${cert.name}`}
                      className="absolute right-3 top-3"
                    />
                    <Award className="h-10 w-10 text-primary/30 transition-transform duration-500 group-hover:scale-110" />
                    {cert.image_url && (
                      <img
                        src={cert.image_url}
                        alt={cert.name}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading={index < 3 ? 'eager' : 'lazy'}
                        decoding="async"
                        onError={(event) => { event.currentTarget.style.display = 'none'; }}
                      />
                    )}
                    <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
                      Voir la fiche
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>

                  <CardHeader className="flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <Award className="h-5 w-5 shrink-0 text-primary" />
                        <span>{cert.name}</span>
                      </CardTitle>
                      <Badge variant="outline" className="shrink-0 text-xs">
                        {new Date(cert.issue_date).getFullYear()}
                      </Badge>
                    </div>
                    <CardDescription>{cert.organization}</CardDescription>
                  </CardHeader>

                  <CardContent>
                    <div className="flex items-center justify-between gap-3 border-t pt-4">
                      {cert.credential_url ? (
                        <a
                          href={cert.credential_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center text-sm text-primary hover:underline"
                          onClick={(event) => event.stopPropagation()}
                          onKeyDown={(event) => event.stopPropagation()}
                        >
                          <ExternalLink className="h-4 w-4 mr-1" />
                          Vérifier
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">Certification vérifiée</span>
                      )}
                      <span className="text-xs font-medium text-primary">Lire →</span>
                    </div>
                  </CardContent>
                </Card>
              </Reveal>
            ))}
          </div>
        )}

        <CertificateReaderModal
          open={selectedIndex !== null}
          certification={selectedIndex !== null ? certifications[selectedIndex] : null}
          total={certifications.length}
          index={selectedIndex ?? 0}
          onOpenChange={(open) => {
            if (open) return;
            setSelectedIndex(null);
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }}
          onNavigate={move}
        />
      </div>
    </div>
  );
}
