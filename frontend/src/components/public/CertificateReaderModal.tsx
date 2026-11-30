import { Award, BadgeCheck, Calendar, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Certification } from '@/types';
import ShareIconButton from '@/components/public/ShareIconButton';
import { publicUrl } from '@/lib/seo';

interface CertificateReaderModalProps {
  open: boolean;
  certification: Certification | null;
  total?: number;
  index?: number;
  onOpenChange: (open: boolean) => void;
  onNavigate?: (direction: -1 | 1) => void;
}

export default function CertificateReaderModal({
  open,
  certification,
  total = 0,
  index = 0,
  onOpenChange,
  onNavigate,
}: CertificateReaderModalProps) {
  if (!certification) return null;

  const issueDate = new Date(certification.issue_date);
  const year = Number.isNaN(issueDate.getTime()) ? '' : issueDate.getFullYear();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        overlayClassName="overlay-in bg-slate-950/70 backdrop-blur-md"
        className="modal-in flex max-h-[90vh] w-[92vw] max-w-4xl flex-col gap-0 overflow-hidden rounded-2xl border-primary/20 bg-background p-0 shadow-2xl [&>button]:text-white [&>button]:opacity-90 [&>button]:hover:bg-white/20"
      >
        <div className="relative h-40 shrink-0 overflow-hidden bg-gradient-to-br from-violet-600 via-indigo-600 to-cyan-500 sm:h-52">
          <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_20%_20%,white_0,transparent_45%),radial-gradient(circle_at_80%_60%,white_0,transparent_40%)]" />
          {certification.image_url && (
            <img
              src={certification.image_url}
              alt={certification.name}
              className="absolute inset-0 h-full w-full object-cover"
              onError={(event) => { event.currentTarget.style.display = 'none'; }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />

          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShareIconButton
                url={publicUrl(`/certifications#certification-${certification.id}`)}
                title={certification.name}
                label={`la certification ${certification.name}`}
                alwaysVisible
              />
              <Badge className="gap-1.5 bg-white/15 text-white backdrop-blur hover:bg-white/25">
                <Award className="h-3.5 w-3.5" />
                Certification
              </Badge>
            </div>

            {total > 1 && (
              <div className="flex items-center gap-1.5">
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-8 w-8 bg-white/15 text-white hover:bg-white/25"
                  onClick={() => onNavigate?.(-1)}
                  aria-label="Certification précédente"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-xs font-medium text-white/90">{index + 1}/{total}</span>
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-8 w-8 bg-white/15 text-white hover:bg-white/25"
                  onClick={() => onNavigate?.(1)}
                  aria-label="Certification suivante"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-6 sm:p-8">
          <DialogHeader className="space-y-2 text-left">
            <DialogTitle className="flex items-start gap-3 text-2xl font-bold tracking-tight sm:text-3xl">
              <BadgeCheck className="mt-1 h-6 w-6 shrink-0 text-primary" />
              <span>{certification.name}</span>
            </DialogTitle>
            <DialogDescription className="text-base text-muted-foreground">
              {certification.organization}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 flex flex-wrap gap-2">
            <Badge variant="secondary" className="gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {Number.isNaN(issueDate.getTime()) ? certification.issue_date : issueDate.toLocaleDateString('fr-FR')}
            </Badge>
            {year && <Badge variant="outline">{year}</Badge>}
            {certification.credential_id && (
              <Badge variant="outline" className="font-mono text-xs">
                {certification.credential_id}
              </Badge>
            )}
          </div>

          {certification.image_url && (
            <div className="mt-6 overflow-hidden rounded-xl border bg-muted/30 p-3">
              <img
                src={certification.image_url}
                alt={`Attestation : ${certification.name}`}
                className="mx-auto max-h-[35vh] w-auto max-w-full rounded-lg object-contain"
                loading="lazy"
                onError={(event) => { event.currentTarget.parentElement?.style.setProperty('display', 'none'); }}
              />
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <p className="text-xs text-muted-foreground">
              Délivrée par {certification.organization}{year ? ` · ${year}` : ''}
            </p>
            <div className="flex flex-wrap gap-2">
              {certification.credential_url && (
                <Button asChild>
                  <a href={certification.credential_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Vérifier l'authenticité
                  </a>
                </Button>
              )}
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Fermer
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
