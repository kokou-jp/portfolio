import { useQuery } from '@tanstack/react-query';
import { settingsService } from '@/services/api';

/** Autorisation globale de partage, définie dans les paramètres admin. */
export function useShareEnabled(): boolean {
  const { data } = useQuery({
    queryKey: ['settings', 'stats'],
    queryFn: settingsService.getPublicStats,
    staleTime: 1000 * 60 * 5,
  });

  // On n'affiche rien tant que l'autorisation admin n'est pas confirmée.
  if (!data) return false;
  return data.data.share_buttons_enabled !== 'false';
}

export async function copyLinkToClipboard(url: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(url);
    return;
  } catch {
    // Repli pour les navigateurs / contextes non sécurisés.
  }

  const input = document.createElement('textarea');
  input.value = url;
  input.style.position = 'fixed';
  input.style.opacity = '0';
  document.body.appendChild(input);
  input.select();
  document.execCommand('copy');
  input.remove();
}

/** Retourne `true` si le lien a été partagé/copié, `false` si l'utilisateur a annulé. */
export async function shareUrl(options: { url: string; title?: string }): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title: options.title, url: options.url });
      return true;
    } catch {
      // L'utilisateur a annulé le partage natif : on ne force pas la copie.
      return false;
    }
  }
  await copyLinkToClipboard(options.url);
  return true;
}
