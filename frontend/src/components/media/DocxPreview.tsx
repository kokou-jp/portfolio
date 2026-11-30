import { useEffect, useState } from 'react';
import { Download, ExternalLink, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DocxPreviewProps {
  url: string;
  filename: string;
  className?: string;
}

/** Aperçu DOCX converti dans le navigateur (aucun service externe). */
export default function DocxPreview({ url, filename, className }: DocxPreviewProps) {
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setHtml(null);

    const load = async () => {
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const arrayBuffer = await response.arrayBuffer();
        const { default: mammoth } = await import('mammoth');
        const result = await mammoth.convertToHtml({ arrayBuffer });
        if (!cancelled) setHtml(result.value);
      } catch {
        if (!cancelled) setError('Impossible de lire ce document dans le navigateur.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => { cancelled = true; };
  }, [url]);

  const fallback = (
    <div className="max-w-lg space-y-4 rounded-2xl border bg-card p-8 text-center shadow-xl">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <FileText className="h-7 w-7" />
      </span>
      <p className="break-all font-semibold">{filename}</p>
      <p className="text-sm text-muted-foreground">
        {error || "L'aperçu intégré n'est pas disponible pour ce fichier."}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" asChild>
          <a href={url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="mr-2 h-4 w-4" />
            Ouvrir
          </a>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <a href={url} download target="_blank" rel="noopener noreferrer">
            <Download className="mr-2 h-4 w-4" />
            Télécharger
          </a>
        </Button>
      </div>
    </div>
  );

  return (
    <div className={cn('flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden p-3 sm:p-6', className)}>
      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Conversion du document...
        </div>
      )}
      {!loading && error && fallback}
      {!loading && !error && html && (
        <article className="docx-preview h-full w-full overflow-y-auto rounded-xl bg-white p-6 text-slate-900 shadow-xl sm:p-10">
          <div dangerouslySetInnerHTML={{ __html: html }} />
        </article>
      )}
    </div>
  );
}
