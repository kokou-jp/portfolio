import { ExternalLink, Eye, Inbox } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { PopularItem } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface PopularListProps {
  title: string;
  description: string;
  items: PopularItem[];
  baseUrl: string;
  isLoading?: boolean;
  emptyLabel?: string;
}

export default function PopularList({
  title,
  description,
  items,
  baseUrl,
  isLoading,
  emptyLabel = 'Aucune donnée',
}: PopularListProps) {
  const hasNoViews = items.length > 0 && items.every((item) => Number(item.views_count) === 0);

  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      <CardHeader className="border-b bg-muted/20">
        <CardTitle className="flex items-center gap-2 text-base">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Eye className="h-3.5 w-3.5" />
          </span>
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
            <Inbox className="h-6 w-6" />
            <p className="text-sm">{emptyLabel}</p>
          </div>
        ) : (
          <>
            <ol className="space-y-1">
              {items.map((item, index) => (
                <li
                  key={item.trackable_id}
                  className="group flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-accent/60"
                >
                  <span
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums',
                      index === 0
                        ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm'
                        : index < 3
                          ? 'bg-primary/10 text-primary'
                          : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium" title={item.title}>
                      {item.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {Number(item.views_count).toLocaleString()} vues
                    </p>
                  </div>
                  {item.slug && (
                    <Button variant="ghost" size="icon" asChild className="shrink-0">
                      <Link
                        to={`${baseUrl}${item.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Ouvrir ${item.title}`}
                      >
                        <ExternalLink className="h-4 w-4 opacity-60 transition-opacity group-hover:opacity-100" />
                      </Link>
                    </Button>
                  )}
                </li>
              ))}
            </ol>
            {hasNoViews && (
              <p className="mt-3 rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                Aucune visite enregistrée pour le moment : les derniers éléments publiés sont affichés.
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
