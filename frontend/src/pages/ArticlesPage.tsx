import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Calendar, Clock, Tag, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { postService } from '@/services/api';
import type { Post, PostCategory } from '@/types';
import { formatDate } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { usePageMeta } from '@/hooks/use-page-meta';
import Reveal from '@/components/public/Reveal';
import ShareIconButton from '@/components/public/ShareIconButton';
import { publicUrl } from '@/lib/seo';

export default function ArticlesPage() {
  usePageMeta({
    title: 'Articles',
    description: 'Découvrez mes articles techniques sur le développement web, l\'architecture et la sécurité.',
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const { data: postsRes, isLoading: postsLoading, error } = useQuery({
    queryKey: ['posts', { search: searchTerm, category: activeCategory, tag: activeTag, page }],
    queryFn: () => postService.getPosts({
      search: searchTerm || undefined,
      category: activeCategory || undefined,
      tag: activeTag || undefined,
      page,
    }),
  });

  const { data: categoriesRes, error: _categoriesError } = useQuery({
    queryKey: ['post-categories'],
    queryFn: () => postService.getCategories(),
  });

  const posts: Post[] = postsRes?.data?.data || [];
  const postCategories: PostCategory[] = categoriesRes?.data || [];

  const allTags = Array.from(
    new Map(posts.flatMap((p) => p.tags || []).map((t) => [t.id, t])).values()
  );

  return (
    <div className="py-16">
      <div className="container mx-auto px-4">
        <Reveal className="text-center mb-12">
          <h1 className="bg-gradient-to-br from-foreground via-foreground to-foreground/60 bg-clip-text text-4xl font-bold text-transparent mb-4 sm:text-5xl">
            Articles
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Découvrez mes réflexions et tutoriels sur le développement web, l'architecture et la sécurité.
          </p>
        </Reveal>

        <Reveal delay={60} className="max-w-2xl mx-auto mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Rechercher un article..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              className="pl-10"
            />
          </div>
        </Reveal>

        {postCategories.length > 0 && (
          <Reveal delay={80} className="flex flex-wrap gap-2 mb-6 justify-center">
            <Button
              variant={activeCategory === null ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setActiveCategory(null);
                setActiveTag(null);
                setPage(1);
              }}
            >
              Tous
            </Button>
            {postCategories.map((cat) => (
              <Button
                key={cat.id}
                variant={activeCategory === cat.slug ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setActiveCategory(cat.slug);
                  setActiveTag(null);
                  setPage(1);
                }}
              >
                {cat.name}
              </Button>
            ))}
          </Reveal>
        )}

        {allTags.length > 0 && (
          <Reveal delay={100} className="flex flex-wrap gap-2 mb-6 justify-center">
            {allTags.map((tag) => (
              <Badge
                key={tag.id}
                variant={activeTag === tag.slug ? 'default' : 'secondary'}
                className="text-xs cursor-pointer"
                onClick={() => {
                  setActiveTag(activeTag === tag.slug ? null : tag.slug);
                  setPage(1);
                }}
              >
                <Tag className="h-3 w-3 mr-1" />
                {tag.name}
              </Badge>
            ))}
          </Reveal>
        )}

        {postsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-64 w-full" />
            ))}
          </div>
        ) : error ? (
          <p className="text-center text-destructive py-12">
            Une erreur est survenue lors du chargement des articles. Veuillez réessayer plus tard.
          </p>
        ) : posts.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">Aucun article ne correspond à votre recherche.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post, index) => (
              <Reveal key={post.id} delay={Math.min(index, 5) * 70}>
                <PostCard post={post} />
              </Reveal>
            ))}
          </div>
        )}

        {(postsRes?.data?.last_page ?? 0) > 1 && (
          <div className="flex items-center justify-center gap-4 mt-8">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Précédent
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {postsRes?.data?.current_page ?? 1} sur {postsRes?.data?.last_page ?? 1}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= (postsRes?.data?.last_page ?? 1)}
              onClick={() => setPage((current) => current + 1)}
            >
              Suivant
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function PostCard({ post }: { post: Post }) {
  return (
    <Card className="lift-on-hover group relative flex h-full flex-col overflow-hidden">
      <Link
        to={`/articles/${post.slug}`}
        aria-label={`Lire l'article : ${post.title}`}
        className="absolute inset-0 z-10 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      />
      <ShareIconButton
        url={publicUrl(`/articles/${post.slug}`)}
        title={post.title}
        label={`l'article ${post.title}`}
        className="absolute right-3 top-3 z-20"
      />
      {post.cover_image_url && (
        <div className="aspect-video overflow-hidden rounded-t-lg">
          <img
            src={post.cover_image_url}
            alt={post.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </div>
      )}
      <CardHeader className="flex-1 pr-12">
        <CardTitle className="text-lg transition-colors group-hover:text-primary">
          {post.title}
        </CardTitle>
        <CardDescription className="line-clamp-2">
          {post.summary || 'Cliquez pour lire l\'article...'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>{post.reading_time} min</span>
          </div>
          {(post.published_at || post.created_at) && (
            <div className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              <span>{formatDate(post.published_at || post.created_at)}</span>
            </div>
          )}
        </div>
        {post.category && (
          <Badge variant="secondary" className="mt-2 text-xs">
            {post.category.name}
          </Badge>
        )}
        <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
          Lire l'article
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        </span>
      </CardContent>
    </Card>
  );
}


