import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowUp,
  Calendar,
  Check,
  Clock,
  Link2,
  List,
  Tag,
  BookOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { postService } from '@/services/api';
import type { Post } from '@/types';
import { formatDate, slugify } from '@/lib/utils';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import Reveal from '@/components/public/Reveal';
import { usePageMeta } from '@/hooks/use-page-meta';

interface Heading {
  id: string;
  title: string;
  level: number;
}

export default function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: postRes, isLoading, error } = useQuery({
    queryKey: ['post', slug],
    queryFn: () => postService.getPost(slug!),
    enabled: !!slug,
  });

  const post = postRes?.data;

  usePageMeta({
    title: post?.title,
    description: post?.summary ?? undefined,
    image: post?.cover_image_url || undefined,
    canonical: post?.slug ? `https://jeanpaul.dev/articles/${post.slug}` : undefined,
  });

  if (!slug) return null;

  return (
    <div className="relative py-12 sm:py-16">
      {/* Halo de fond en mouvement doux */}
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-80 w-[36rem] max-w-full -translate-x-1/2 rounded-full bg-primary/10 blur-[110px] animate-glow" />

      <div className="container mx-auto px-4">
        <Reveal className="mb-6">
          <Button asChild variant="ghost" className="group">
            <Link to="/articles">
              <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
              Retour aux articles
            </Link>
          </Button>
        </Reveal>

        {isLoading ? (
          <div className="mx-auto max-w-4xl space-y-6">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="aspect-video w-full rounded-xl" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : error ? (
          <p className="py-12 text-center text-destructive">
            Une erreur est survenue lors du chargement de l’article. Veuillez réessayer plus tard.
          </p>
        ) : !post ? (
          <p className="py-12 text-center text-muted-foreground">Article introuvable.</p>
        ) : (
          <ArticleContent post={post} />
        )}
      </div>
    </div>
  );
}

function ArticleContent({ post }: { post: Post }) {
  const [activeId, setActiveId] = useState('');
  const [copied, setCopied] = useState(false);
  const [showTop, setShowTop] = useState(false);

  const headings = useMemo<Heading[]>(() => {
    const matches = post.content.match(/^#{2,3}\s+.+$/gm) ?? [];
    return matches.map((line) => {
      const level = line.startsWith('###') ? 3 : 2;
      const title = line.replace(/^#{2,3}\s+/, '').replace(/[*_`]/g, '').trim();
      return { id: slugify(title), title, level };
    });
  }, [post.content]);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 600);
      let current = headings[0]?.id ?? '';
      for (const heading of headings) {
        const element = document.getElementById(heading.id);
        if (element && element.getBoundingClientRect().top <= 180) current = heading.id;
      }
      setActiveId(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [headings]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_230px]">
          <article className="min-w-0 space-y-8">
            <Reveal>
              <header className="space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge className="gap-1.5 px-3 py-1">
                    <BookOpen className="h-3.5 w-3.5" />
                    Lecture
                  </Badge>
                  {post.category && (
                    <Badge variant="secondary" className="gap-1.5 px-3 py-1">
                      {post.category.name}
                    </Badge>
                  )}
                  <span className="h-px w-8 bg-gradient-to-r from-primary to-transparent" />
                  <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                    Article
                  </span>
                </div>

                <h1 className="max-w-4xl bg-gradient-to-br from-foreground via-foreground to-foreground/60 bg-clip-text text-4xl font-bold leading-tight tracking-tight text-transparent sm:text-5xl">
                  {post.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" />
                    {formatDate(post.published_at || post.created_at)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4" />
                    {post.reading_time || 1} min de lecture
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1.5 px-2 text-xs"
                    onClick={copyLink}
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Link2 className="h-3.5 w-3.5" />}
                    {copied ? 'Lien copié' : 'Copier le lien'}
                  </Button>
                </div>
              </header>
            </Reveal>

            {post.cover_image_url && (
              <Reveal delay={80}>
                <div className="group relative aspect-video overflow-hidden rounded-2xl border bg-muted shadow-xl shadow-primary/5">
                  <div className="pointer-events-none absolute inset-0 -z-0 bg-gradient-to-t from-background/40 via-transparent to-transparent" />
                  <img
                    src={post.cover_image_url}
                    alt={post.title}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                </div>
              </Reveal>
            )}

            {post.summary && (
              <Reveal delay={100}>
                <p className="border-l-[3px] border-primary pl-5 text-lg leading-relaxed text-muted-foreground sm:text-xl">
                  {post.summary}
                </p>
              </Reveal>
            )}

            <Reveal delay={120}>
              <div className="article-prose reader-card rounded-2xl border border-primary/10 bg-card/60 p-6 shadow-sm backdrop-blur sm:p-8">
                <MarkdownRenderer content={post.content || ''} />
              </div>
            </Reveal>

            {post.tags && post.tags.length > 0 && (
              <Reveal delay={60}>
                <div className="flex flex-wrap items-center gap-2 border-t pt-6">
                  <span className="mr-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Tag className="h-3.5 w-3.5" />
                    Tags :
                  </span>
                  {post.tags.map((tag) => (
                    <Badge key={tag.id} variant="outline" className="text-xs transition-colors hover:bg-accent">
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              </Reveal>
            )}

            <div className="flex items-center gap-4 py-2 text-xs font-medium uppercase tracking-widest text-muted-foreground">
              <span className="h-px flex-1 bg-gradient-to-r from-transparent to-border" />
              Fin de l'article
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-border" />
            </div>
          </article>

          {headings.length > 0 && (
            <aside className="hidden xl:block">
              <div className="sticky top-24 rounded-xl border bg-card/70 p-4 backdrop-blur">
                <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  <List className="h-3.5 w-3.5" />
                  Sommaire
                </p>
                <nav className="space-y-1">
                  {headings.map((heading) => (
                    <a
                      key={heading.id}
                      href={`#${heading.id}`}
                      className={`block rounded-md py-1.5 text-sm leading-snug transition-all ${
                        heading.level === 3 ? 'pl-5 text-xs' : 'pl-2 font-medium'
                      } ${
                        activeId === heading.id
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                      }`}
                    >
                      {heading.title}
                    </a>
                  ))}
                </nav>
              </div>
            </aside>
          )}
        </div>
      </div>

      {showTop && (
        <Button
          size="icon"
          aria-label="Retour en haut"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-6 z-40 h-11 w-11 rounded-full shadow-xl transition-transform hover:scale-110"
        >
          <ArrowUp className="h-5 w-5" />
        </Button>
      )}
    </>
  );
}
