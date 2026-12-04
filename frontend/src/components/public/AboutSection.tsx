import { useQuery } from '@tanstack/react-query';
import { profileService } from '@/services/api';
import { Skeleton } from '@/components/ui/skeleton';
import { Briefcase, MapPin, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function AboutSection() {
  const { data: profileRes, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: () => profileService.getPublicProfile(),
  });

  const profile = profileRes?.data;

  if (isLoading || !profile) {
    return (
      <section className="py-20">
        <div className="container mx-auto px-4">
          <Skeleton className="h-8 w-48 mb-8 mx-auto" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
            <Skeleton className="h-64 w-full rounded-lg" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="about" className="relative py-24">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
      <div className="container mx-auto px-4">
        <div className="mb-12 text-center">
          <Badge variant="secondary" className="mb-4 gap-1.5 px-3 py-1">
            <Sparkles className="h-3.5 w-3.5" />
            Présentation
          </Badge>
          <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">À propos</h2>
          <p className="mt-3 text-muted-foreground">Un aperçu de mon parcours et de ma façon de construire.</p>
        </div>

        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <div className="absolute -inset-3 -z-10 rounded-3xl bg-gradient-to-br from-primary/15 via-transparent to-cyan-500/15 blur-xl" />
            <div className="overflow-hidden rounded-3xl border bg-card/50 p-2 shadow-xl backdrop-blur">
              {profile.about_avatar_url || profile.avatar_url ? (
                <img
                  src={profile.about_avatar_url || profile.avatar_url}
                  alt="Portrait professionnel"
                  className="aspect-[4/5] w-full rounded-2xl object-cover"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="flex aspect-[4/5] w-full items-center justify-center rounded-2xl bg-muted">
                  <span className="text-7xl font-semibold text-muted-foreground">
                    {profile.user?.name?.charAt(0) || 'J'}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <p className="text-lg leading-relaxed text-muted-foreground sm:text-xl">
              {profile.long_bio || profile.bio || 'Développeur passionné avec plusieurs années d\'expérience dans la création de produits web fiables et élégants.'}
            </p>

            <div className="flex flex-wrap gap-3">
              {profile.location && (
                <div className="inline-flex items-center gap-2 rounded-full border bg-background/60 px-4 py-2 text-sm">
                  <MapPin className="h-4 w-4 text-primary" />
                  <span>{profile.location}</span>
                </div>
              )}
              {profile.availability_status && (
                <div className="inline-flex items-center gap-2 rounded-full border bg-background/60 px-4 py-2 text-sm">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>{profile.availability_status}</span>
                </div>
              )}
              {profile.title && (
                <div className="inline-flex items-center gap-2 rounded-full border bg-background/60 px-4 py-2 text-sm">
                  <Briefcase className="h-4 w-4 text-primary" />
                  <span>{profile.title}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {['Web Development', 'API Design', 'Cloud Architecture', 'Performance'].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-sm font-medium text-foreground/80"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
