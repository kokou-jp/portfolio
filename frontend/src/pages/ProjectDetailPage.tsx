import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, Calendar, Eye, ExternalLink, Images, Layers, Sparkles } from 'lucide-react';
import { GithubIcon } from '@/components/ui/social-icons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { projectService } from '@/services/api';
import type { Project } from '@/types';
import { usePageMeta } from '@/hooks/use-page-meta';
import { FilePreviewModal } from '@/components/media/FilePreviewModal';
import Reveal from '@/components/public/Reveal';
import { generateProjectMeta } from '@/lib/seo';
import ShareButtons from '@/components/public/ShareButtons';

export default function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: projectRes, isLoading } = useQuery({
    queryKey: ['project', slug],
    queryFn: () => projectService.getProject(slug!),
    enabled: !!slug,
  });

  const seo = projectRes?.data ? generateProjectMeta(projectRes.data) : undefined;

  usePageMeta({
    title: seo?.title,
    description: seo?.description,
    image: seo?.image,
    canonical: seo?.canonical,
  });

  if (!slug) return null;

  return (
    <div className="py-12 sm:py-16">
      <div className="container mx-auto px-4">
        <Reveal className="mb-6">
          <Button asChild variant="ghost" className="group">
            <Link to="/projects">
              <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
              Retour aux projets
            </Link>
          </Button>
        </Reveal>

        {isLoading ? (
          <div className="space-y-6">
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="aspect-video w-full rounded-2xl" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : !projectRes?.data ? (
          <p className="py-12 text-center text-muted-foreground">Projet introuvable.</p>
        ) : (
          <ProjectDetail project={projectRes.data} />
        )}
      </div>
    </div>
  );
}

function ProjectDetail({ project }: { project: Project }) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const skills = project.skills || [];
  const images = project.images || [];
  const gallery = [
    ...(project.main_image_url
      ? [{ url: project.main_image_url, title: project.title, mimeType: 'image/*', type: 'image' }]
      : []),
    ...images.map((img, i) => ({
      url: img.url,
      title: `${project.title} — visuel ${i + 1}`,
      mimeType: 'image/*',
      type: 'image',
    })),
  ];

  const githubButton = project.github_url && (
    <Button asChild>
      <a href={project.github_url} target="_blank" rel="noopener noreferrer">
        <GithubIcon className="mr-2 h-4 w-4" />
        Code source
        <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" />
      </a>
    </Button>
  );

  const demoButton = project.demo_url && (
    <Button asChild variant="outline" className="bg-background/60 backdrop-blur">
      <a href={project.demo_url} target="_blank" rel="noopener noreferrer">
        <ExternalLink className="mr-2 h-4 w-4" />
        Voir la démo
      </a>
    </Button>
  );

  return (
    <article className="space-y-10">
      <Reveal>
        <header className="relative overflow-hidden rounded-3xl border border-primary/10 bg-gradient-to-br from-primary/10 via-background to-cyan-500/10 p-6 sm:p-10">
          <div className="animate-glow pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
          <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Projet
                </Badge>
                {project.category && <Badge variant="outline">{project.category.name}</Badge>}
                {project.is_featured && <Badge variant="secondary">Vedette</Badge>}
              </div>

              <h1 className="max-w-3xl bg-gradient-to-br from-foreground via-foreground to-foreground/60 bg-clip-text text-4xl font-bold leading-tight tracking-tight text-transparent sm:text-5xl">
                {project.title}
              </h1>

              {project.short_description && (
                <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
                  {project.short_description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {project.project_date && (
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" />
                    {new Date(project.project_date).toLocaleDateString('fr-FR', {
                      year: 'numeric',
                      month: 'long',
                    })}
                  </span>
                )}
                {skills.length > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Layers className="h-4 w-4" />
                    {skills.length} technologie{skills.length > 1 ? 's' : ''}
                  </span>
                )}
                {gallery.length > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Images className="h-4 w-4" />
                    {gallery.length} visuel{gallery.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-start gap-2">
              <div className="flex flex-wrap gap-2">{githubButton}{demoButton}</div>
              <ShareButtons url={generateProjectMeta(project).canonical} title={project.title} className="text-muted-foreground" />
            </div>
          </div>
        </header>
      </Reveal>

      {project.main_image_url && (
        <Reveal delay={80}>
          <button
            type="button"
            onClick={() => setPreviewIndex(0)}
            aria-label={`Agrandir l'image de ${project.title}`}
            className="group relative block aspect-[16/9] w-full overflow-hidden rounded-2xl border shadow-xl shadow-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <img
              src={project.main_image_url}
              alt={project.title}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              loading="lazy"
            />
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
            <span className="pointer-events-none absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition-transform group-hover:scale-105">
              <Eye className="h-3.5 w-3.5" />
              Agrandir
            </span>
          </button>
        </Reveal>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0 space-y-8">
          <Reveal delay={100}>
            <section className="reader-card rounded-2xl border bg-card/60 p-6 backdrop-blur sm:p-8">
              <h2 className="mb-5 flex items-center gap-3 text-xl font-semibold tracking-tight">
                <span className="h-5 w-1 rounded-full bg-gradient-to-b from-primary to-cyan-400" />
                À propos du projet
              </h2>
              <div className="article-prose">
                <p className="whitespace-pre-wrap">
                  {project.full_description || project.short_description}
                </p>
              </div>
            </section>
          </Reveal>

          {images.length > 0 && (
            <Reveal delay={120}>
              <section className="space-y-4">
                <h2 className="flex items-center gap-3 text-xl font-semibold tracking-tight">
                  <span className="h-5 w-1 rounded-full bg-gradient-to-b from-cyan-400 to-fuchsia-500" />
                  Galerie
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {images.map((img, idx) => {
                    const galleryIndex = project.main_image_url ? idx + 1 : idx;
                    return (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setPreviewIndex(galleryIndex)}
                        aria-label={`Agrandir le visuel ${idx + 1}`}
                        className="group relative aspect-video overflow-hidden rounded-xl border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      >
                        <img
                          src={img.url}
                          alt={`${project.title} — visuel ${idx + 1}`}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                        <span className="pointer-events-none absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/25" />
                        <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/60 p-2 text-white opacity-0 transition-opacity group-hover:opacity-100">
                          <Eye className="h-4 w-4" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </Reveal>
          )}
        </div>

        <Reveal delay={140}>
          <aside className="space-y-4">
            <div className="sticky top-24 space-y-4">
              {skills.length > 0 && (
                <div className="rounded-2xl border bg-card/70 p-5 backdrop-blur">
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    <Layers className="h-3.5 w-3.5" />
                    Stack technique
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((skill) => (
                      <Badge key={skill.id} variant="secondary" className="text-xs">
                        {skill.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {(githubButton || demoButton) && (
                <div className="rounded-2xl border bg-card/70 p-5 backdrop-blur">
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Liens utiles
                  </h3>
                  <div className="flex flex-col gap-2 [&_button]:w-full [&_a]:w-full [&_a]:justify-center">
                    {githubButton}
                    {demoButton}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-primary/10 bg-gradient-to-br from-primary/10 to-cyan-500/10 p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Statut
                </p>
                <p className="mt-2 text-lg font-semibold">
                  {project.status === 'published' ? 'Projet publié' : 'Projet en cours'}
                </p>
                {project.project_date && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {new Date(project.project_date).toLocaleDateString('fr-FR', {
                      year: 'numeric',
                      month: 'long',
                    })}
                  </p>
                )}
              </div>
            </div>
          </aside>
        </Reveal>
      </div>

      <FilePreviewModal
        open={previewIndex !== null}
        onOpenChange={(open) => !open && setPreviewIndex(null)}
        item={previewIndex !== null ? gallery[previewIndex] : null}
        items={gallery}
        index={previewIndex ?? 0}
        onIndexChange={setPreviewIndex}
      />
    </article>
  );
}
