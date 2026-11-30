import { useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { GeneratedMeta } from '@/lib/seo';
import { cn } from '@/lib/utils';

interface GeneratedMetaCardProps {
  meta: GeneratedMeta;
  className?: string;
}

function CopyLine({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className="flex items-start gap-2 rounded-md border bg-muted/40 p-2">
        <p className={cn('min-w-0 flex-1 break-words text-sm', label === 'Description' ? 'text-muted-foreground' : 'font-medium')}>
          {value}
        </p>
        <Button type="button" size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => void copy()} aria-label={`Copier ${label}`}>
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
        </Button>
      </div>
    </div>
  );
}

/** Aperçu du meta SEO généré automatiquement depuis le contenu. */
export default function GeneratedMetaCard({ meta, className }: GeneratedMetaCardProps) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Search className="h-5 w-5 text-primary" />
          Meta SEO généré
        </CardTitle>
        <CardDescription>
          Titres et descriptions calculés automatiquement à partir du contenu, utilisés sur la page publique.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <CopyLine label="Titre" value={`${meta.title} | Jean Paul — Développeur Full-Stack`} />
        <CopyLine label="Description" value={meta.description} />
        <CopyLine label="URL canonique" value={meta.canonical} />
        {meta.image && <CopyLine label="Image OpenGraph" value={meta.image} />}
      </CardContent>
    </Card>
  );
}
