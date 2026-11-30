import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, ExternalLink, Star } from 'lucide-react';
import { GithubIcon } from '@/components/ui/social-icons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';
import { publicUrl } from '@/lib/seo';
import ShareIconButton from '@/components/public/ShareIconButton';
import type { Project } from '@/types';

/**
 * Carte publique de projet : toute la surface ouvre la lecture du projet.
 * Les liens externes (GitHub / démo) restent cliquables grâce à un z-index supérieur.
 */
export default function PublicProjectCard({ project }: { project: Project }) {
  const date = project.project_date || project.created_at;

  return (
    <Card className="lift-on-hover group relative flex h-full flex-col overflow-hidden">
      <Link
        to={`/projects/${project.slug}`}
        aria-label={`Lire le projet : ${project.title}`}
        className="absolute inset-0 z-10 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      />

      <div className="group/image relative aspect-video overflow-hidden bg-muted">
        <ShareIconButton
          url={publicUrl(`/projects/${project.slug}`)}
          title={project.title}
          label={`le projet ${project.title}`}
          className="absolute right-3 top-3"
        />
        {project.main_image_url ? (
          <img
            src={project.main_image_url}
            alt={project.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/10 via-background to-cyan-500/10 text-3xl font-bold text-primary/40">
            {project.title.charAt(0)}
          </div>
        )}
      </div>

      <CardHeader className="flex-1">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-lg transition-colors group-hover:text-primary sm:text-xl">
            {project.title}
          </CardTitle>
          {project.is_featured && (
            <Star className="mt-1 h-4 w-4 shrink-0 fill-yellow-500 text-yellow-500" aria-label="Projet vedette" />
          )}
        </div>
        {project.category && (
          <Badge variant="outline" className="w-fit text-xs">
            {project.category.name}
          </Badge>
        )}
        <CardDescription className="line-clamp-2">
          {project.short_description}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {project.skills?.slice(0, 4).map((skill) => (
            <Badge key={skill.id} variant="secondary" className="text-xs">
              {skill.name}
            </Badge>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {project.github_url && (
            <a
              href={project.github_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Code source de ${project.title}`}
              onClick={(event) => event.stopPropagation()}
              className="relative z-20 p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <GithubIcon className="h-4 w-4" />
            </a>
          )}
          {project.demo_url && (
            <a
              href={project.demo_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Démo de ${project.title}`}
              onClick={(event) => event.stopPropagation()}
              className="relative z-20 p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
          {date && (
            <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              {formatDate(date)}
            </span>
          )}
        </div>

        <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
          Lire le projet
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        </span>
      </CardContent>
    </Card>
  );
}
