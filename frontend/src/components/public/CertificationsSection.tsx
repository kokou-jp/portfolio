import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { timelineService } from '@/services/api';
import type { Certification } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ExternalLink, Award } from 'lucide-react';
import CertificateReaderModal from '@/components/public/CertificateReaderModal';
import ShareIconButton from '@/components/public/ShareIconButton';
import { publicUrl } from '@/lib/seo';

export default function CertificationsSection() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const { data: certificationsRes, isLoading } = useQuery({
    queryKey: ['certifications'],
    queryFn: () => timelineService.getCertifications(),
  });

  const certifications: Certification[] = useMemo(
    () => certificationsRes?.data || [],
    [certificationsRes?.data]
  );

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

  if (isLoading) {
    return (
      <section className="py-20">
        <div className="container mx-auto px-4">
          <Skeleton className="h-8 w-48 mb-12 mx-auto" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-48 w-full" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="certifications" className="py-20">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl font-bold text-center mb-2">Certifications</h2>
        <p className="text-center text-muted-foreground mb-12">Reconnaissances professionnelles</p>

        {certifications.length === 0 ? (
          <p className="text-center text-muted-foreground">Aucune certification pour le moment.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certifications.map((cert, index) => (
              <Card
                key={cert.id}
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
                className="group cursor-pointer transition-transform duration-200 hover:scale-[1.02] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-t-lg bg-gradient-to-br from-primary/10 via-background to-cyan-500/10">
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
                      loading={index < 2 ? 'eager' : 'lazy'}
                      decoding="async"
                      onError={(event) => { event.currentTarget.style.display = 'none'; }}
                    />
                  )}
                </div>
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle className="flex items-center gap-2">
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
                  {cert.credential_url && (
                    <a
                      href={cert.credential_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-sm text-primary hover:underline"
                      onClick={(event) => event.stopPropagation()}
                      onKeyDown={(event) => event.stopPropagation()}
                    >
                      <ExternalLink className="h-4 w-4 mr-1" />
                      Vérifier le certificat
                    </a>
                  )}
                  {cert.credential_id && (
                    <p className="text-xs text-muted-foreground mt-2">
                      ID: {cert.credential_id}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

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
    </section>
  );
}
