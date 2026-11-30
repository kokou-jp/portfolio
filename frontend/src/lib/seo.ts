import type { Post, Project } from '@/types';

export interface GeneratedMeta {
  title: string;
  description: string;
  image?: string;
  canonical: string;
}

const SITE_TITLE = 'Jean Paul — Développeur Full-Stack';
const SITE_URL = (import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : ''))
  .replace(/\/+$/, '');

/** URL publique absolue, utilisée pour les canoniques et le partage. */
export function publicUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Nettoie Markdown / HTML pour produire une description lisible. */
export function plainText(value?: string | null): string {
  if (!value) return '';
  return value
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/[*_>`~|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncateDescription(text: string, max = 155): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export function buildMeta(options: {
  title?: string | null;
  description?: string | null;
  image?: string | null;
  path: string;
}): GeneratedMeta {
  const cleanTitle = plainText(options.title) || SITE_TITLE;
  const cleanDescription = truncateDescription(
    plainText(options.description) ||
      `Découvrez ${cleanTitle} sur le portfolio de ${SITE_TITLE}.`
  );

  return {
    title: cleanTitle,
    description: cleanDescription,
    image: options.image || undefined,
    canonical: publicUrl(options.path),
  };
}

export function generatePostMeta(post: Post): GeneratedMeta {
  return buildMeta({
    title: post.title,
    description: post.summary || post.content,
    image: post.cover_image_url,
    path: `/articles/${post.slug}`,
  });
}

export function generateProjectMeta(project: Project): GeneratedMeta {
  return buildMeta({
    title: project.title,
    description: project.short_description || project.full_description,
    image: project.main_image_url,
    path: `/projects/${project.slug}`,
  });
}
