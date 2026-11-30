import { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { copyLinkToClipboard, shareUrl, useShareEnabled } from '@/hooks/use-share';
import { cn } from '@/lib/utils';

interface ShareButtonsProps {
  url?: string;
  title?: string;
  className?: string;
}

/** Boutons de partage pilotés par le réglage admin `share_buttons_enabled`. */
export default function ShareButtons({ url, title, className }: ShareButtonsProps) {
  const enabled = useShareEnabled();
  const [copied, setCopied] = useState(false);

  if (!enabled) return null;

  const target = url || (typeof window !== 'undefined' ? window.location.href : '');

  const copyLink = async () => {
    await copyLinkToClipboard(target);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const share = async () => {
    await shareUrl({ url: target, title });
  };

  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      <Button variant="ghost" size="sm" className="h-7 gap-1.5 px-2 text-xs" onClick={() => void share()}>
        <Share2 className="h-3.5 w-3.5" />
        Partager
      </Button>
      <Button variant="ghost" size="sm" className="h-7 gap-1.5 px-2 text-xs" onClick={() => void copyLink()}>
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? 'Lien copié' : 'Copier le lien'}
      </Button>
    </div>
  );
}
