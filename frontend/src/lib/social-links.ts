import type { SocialLink } from '@/types';

/**
 * Normalise une plateforme ou une URL pour détecter les doublons :
 * casse, `www.`, protocole et slash final sont ignorés.
 */
function normalize(value?: string | null): string {
  return (value || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/+$/, '');
}

/**
 * Supprime les liens sociaux en double (même plateforme, ou même URL si la
 * plateforme est vide). Le premier lien rencontré est conservé.
 *
 * Utilisé par le hero, le contact et le footer pour éviter qu'une même icône
 * s'affiche plusieurs fois.
 */
export function dedupeSocialLinks(links: SocialLink[]): SocialLink[] {
  const seen = new Set<string>();
  const unique: SocialLink[] = [];

  for (const link of links) {
    const key = normalize(link.platform) || normalize(link.url);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(link);
  }

  return unique;
}
