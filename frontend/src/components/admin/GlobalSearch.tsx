import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  Briefcase,
  Code2,
  File,
  FileText,
  FolderOpen,
  GraduationCap,
  Image,
  Loader2,
  MessageSquare,
  Search,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { searchService } from '@/services/api';
import { cn } from '@/lib/utils';

const icons: Record<string, LucideIcon> = {
  folder: FolderOpen,
  'file-text': FileText,
  'message-square': MessageSquare,
  code: Code2,
  briefcase: Briefcase,
  'graduation-cap': GraduationCap,
  award: Award,
  image: Image,
  file: File,
  settings: Settings,
};

interface GlobalSearchProps {
  className?: string;
  autoFocus?: boolean;
}

export default function GlobalSearch({ className, autoFocus }: GlobalSearchProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(false);

  // Le raccourci Cmd/Ctrl + K permet d'ouvrir la recherche depuis n'importe où.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const { data, isFetching, isError } = useQuery({
    queryKey: ['global-search', debounced],
    queryFn: () => searchService.global(debounced),
    enabled: debounced.length >= 2,
  });

  const results = data?.data;
  const groups = results?.groups ?? [];
  const hasResults = groups.length > 0;

  const goTo = (url: string) => {
    navigate(url);
    setOpen(false);
    setQuery('');
    setDebounced('');
    inputRef.current?.blur();
  };

  return (
    <div className={cn('relative w-full', className)}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          autoFocus={autoFocus}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setOpen(false);
              inputRef.current?.blur();
            }
            if (event.key === 'Enter' && groups.length > 0) {
              const first = groups[0].items[0];
              if (first) goTo(first.url);
            }
          }}
          placeholder="Rechercher dans tout le site (Ctrl+K)..."
          aria-label="Recherche globale"
          role="combobox"
          aria-expanded={open}
          className="border-0 shadow-none focus-visible:ring-0 pl-6 px-0"
        />
        {isFetching && (
          <Loader2 className="absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
      </div>

      {open && debounced.length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[60vh] overflow-y-auto rounded-lg border bg-popover p-2 text-popover-foreground shadow-xl">
          {isError ? (
            <p className="px-3 py-4 text-sm text-destructive">
              La recherche est momentanément indisponible.
            </p>
          ) : !hasResults ? (
            <p className="px-3 py-4 text-sm text-muted-foreground">
              Aucun résultat pour « {debounced} ».
            </p>
          ) : (
            <>
              <p className="px-3 pb-2 text-xs text-muted-foreground">
                {results?.total} résultat{results && results.total > 1 ? 's' : ''} trouvé
                {results && results.total > 1 ? 's' : ''}
              </p>
              {groups.map((group) => {
                const Icon = icons[group.icon] ?? Search;
                return (
                  <div key={group.key} className="mb-1 last:mb-0">
                    <p className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <Icon className="h-3.5 w-3.5" />
                      {group.label}
                      {group.total > group.items.length && (
                        <span className="font-normal normal-case">
                          ({group.total})
                        </span>
                      )}
                    </p>
                    {group.items.map((item) => (
                      <button
                        key={`${group.key}-${item.id}`}
                        type="button"
                        onClick={() => goTo(item.url)}
                        className="flex w-full flex-col items-start rounded-md px-3 py-2 text-left transition-colors hover:bg-accent focus:bg-accent focus:outline-none"
                      >
                        <span className="truncate text-sm font-medium">{item.title}</span>
                        <span className="w-full truncate text-xs text-muted-foreground">
                          {item.subtitle}
                        </span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}
