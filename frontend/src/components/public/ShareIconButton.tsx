import { useState, type MouseEvent } from 'react';
import { Check, Share2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { shareUrl, useShareEnabled } from '@/hooks/use-share';

interface ShareIconButtonProps {
  url?: string;
  title?: string;
  label?: string;
  className?: string;
  /** Visible en permanence (utile dans une modale ou une fiche). */
  alwaysVisible?: boolean;
}

/**
 * Icône de partage compacte, affichée au survol des cartes publiques.
 * Respecte l'autorisation globale définie par l'administrateur.
 */
export default function ShareIconButton({
  url,
  title,
  label,
  className,
  alwaysVisible = false,
}: ShareIconButtonProps) {
  const enabled = useShareEnabled();
  const [copied, setCopied] = useState(false);

  if (!enabled) return null;

  const share = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const target = url || (typeof window !== 'undefined' ? window.location.href : '');
    if (await shareUrl({ url: target, title })) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={(event) => void share(event)}
      onKeyDown={(event) => event.stopPropagation()}
      aria-label={`Partager ${label || title || 'ce contenu'}`}
      title={copied ? 'Lien copié' : 'Partager'}
      className={cn(
        'relative z-20 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/60 text-white shadow-lg backdrop-blur transition-all duration-200 hover:scale-110 hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        alwaysVisible ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100',
        copied && 'bg-emerald-500 opacity-100',
        className
      )}
    >
      {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
    </button>
  );
}
