import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { projectService } from '@/services/api';
import type { Category, Project } from '@/types';
import { usePageMeta } from '@/hooks/use-page-meta';
import Reveal from '@/components/public/Reveal';
import PublicProjectCard from '@/components/public/PublicProjectCard';

export default function ProjectsPage() {
  usePageMeta({ title: 'Projets', description: 'Découvrez mes projets professionnels et personnels.' });
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const { data: projectsRes, isLoading } = useQuery({
    queryKey: ['projects-list'],
    queryFn: () => projectService.getProjects({ per_page: '50' }),
  });
  const { data: categoriesRes } = useQuery({ queryKey: ['categories'], queryFn: () => projectService.getCategories() });

  const projects: Project[] = projectsRes?.data?.data || [];
  const categories: Category[] = categoriesRes?.data || [];

  const filtered = useMemo(() => projects.filter((p) => {
    const q = searchTerm.toLowerCase();
    const matchSearch = !q || p.title.toLowerCase().includes(q) || p.short_description.toLowerCase().includes(q);
    const matchCat = !activeCategory || p.category?.slug === activeCategory || p.category_id === activeCategory;
    return matchSearch && matchCat;
  }), [projects, searchTerm, activeCategory]);

  const featured = filtered.filter((p) => p.is_featured);
  const others = filtered.filter((p) => !p.is_featured);

  return (
    <div className="py-16">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Mes Projets</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">Découvrez mes projets professionnels et personnels, conçus avec passion et technologie.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Rechercher un projet..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant={activeCategory === null ? 'default' : 'outline'} size="sm" onClick={() => setActiveCategory(null)}>Tous</Button>
            {categories.map((cat) => (
              <Button key={cat.id} variant={activeCategory === cat.slug ? 'default' : 'outline'} size="sm" onClick={() => setActiveCategory(cat.slug)}>{cat.name}</Button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-72 w-full" />)}</div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">Aucun projet ne correspond à votre recherche.</p>
        ) : (
          <div className="space-y-10">
            {featured.length > 0 && (
              <section>
                <h2 className="text-xl font-semibold mb-4">Projets vedettes</h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {featured.map((p, index) => (
                    <Reveal key={p.id} delay={index * 70}>
                      <PublicProjectCard project={p} />
                    </Reveal>
                  ))}
                </div>
              </section>
            )}
            <section>
              {featured.length > 0 && <h2 className="text-xl font-semibold mb-4">Tous les projets</h2>}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(featured.length > 0 ? others : filtered).map((p, index) => (
                  <Reveal key={p.id} delay={Math.min(index, 6) * 60}>
                    <PublicProjectCard project={p} />
                  </Reveal>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

