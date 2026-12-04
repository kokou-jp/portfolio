import { useState } from 'react';
import { ArrowRight, Download, Eye, MapPin, Sparkles } from 'lucide-react';
import { GithubIcon, LinkedinIcon, TwitterIcon } from '@/components/ui/social-icons';
import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { profileService, cvService, settingsService } from '@/services/api';
import type { Profile, SocialLink, CvFile } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import CvReaderModal from '@/components/public/CvReaderModal';

const socialIcons: Record<string, React.ElementType> = {
  github: GithubIcon,
  linkedin: LinkedinIcon,
  twitter: TwitterIcon,
  'Twitter/X': TwitterIcon,
  globe: ExternalLink,
};

export default function HeroSection() {
  const [showCv, setShowCv] = useState(false);

  const { data: profileRes, isLoading: profileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: () => profileService.getPublicProfile(),
  });

  const { data: socialRes } = useQuery({
    queryKey: ['social-links'],
    queryFn: () => profileService.getSocialLinks(),
  });

  const { data: cvRes } = useQuery({
    queryKey: ['cv'],
    queryFn: () => cvService.getActive(),
    retry: false,
  });

  const { data: settingsRes } = useQuery({
    queryKey: ['settings-stats'],
    queryFn: () => settingsService.getPublicStats(),
    staleTime: 1000 * 60 * 10,
  });

  const settings = settingsRes?.data || {};

  const profile: Profile | undefined = profileRes?.data;
  const socialLinks: SocialLink[] = socialRes?.data || [];
  const activeCv: CvFile | undefined = cvRes?.data;

  const openCvInModal = async () => {
    if (!activeCv) return;
    setShowCv(true);
    try { await cvService.download(); } catch { /* ignore count failure */ }
  };

  const stats = [
    { label: 'Projets', value: settings.personal_projects_count || '10+' },
    { label: 'Technologies', value: settings.years_experience_count ? `${settings.years_experience_count}+` : '5+' },
    { label: "Années d'expérience", value: settings.years_experience_count || '5+' },
  ];

  if (profileLoading || !profile) {
    return (
      <section className="min-h-screen flex items-center justify-center">
        <div className="container mx-auto px-4 py-20">
          <Skeleton className="h-16 w-64 mb-4" />
          <Skeleton className="h-6 w-96 mb-8" />
          <div className="flex gap-4">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
      </section>
    );
  }

  const name = profile.user?.name || 'Jean Paul';
  const [firstName, ...rest] = name.split(' ');
  const lastName = rest.join(' ');

  return (
    <section className="relative flex min-h-screen items-center overflow-hidden pt-20">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,hsl(var(--primary)/0.18),transparent)]" />
      <div className="animate-glow pointer-events-none absolute -left-32 top-1/4 -z-10 h-96 w-96 rounded-full bg-primary/15 blur-[120px]" />
      <div className="pointer-events-none absolute -right-20 bottom-0 -z-10 h-80 w-80 rounded-full bg-cyan-500/10 blur-[100px]" />

      <div className="container mx-auto px-4 py-16 sm:py-20">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-2 lg:gap-16">
          <div className="space-y-7">
            <Badge
              variant="secondary"
              className="animate-fade-in-up w-fit gap-2 px-4 py-1.5 text-sm font-medium"
              style={{ animationDelay: '60ms' }}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              {profile.availability_status || 'Disponible pour un projet'}
            </Badge>

            <div className="animate-fade-in-up space-y-3" style={{ animationDelay: '120ms' }}>
              <p className="text-base font-medium tracking-wide text-muted-foreground sm:text-lg">
                Bonjour, je suis
              </p>
              <h1 className="text-4xl font-semibold leading-[0.98] tracking-tight sm:text-5xl md:text-6xl xl:text-7xl">
                <span className="block">{firstName}</span>
                {lastName && (
                  <span className="animate-shine block bg-gradient-to-r from-primary via-cyan-400 to-fuchsia-500 bg-clip-text text-transparent">
                    {lastName}
                  </span>
                )}
              </h1>
            </div>

            <p
              className="animate-fade-in-up flex items-center gap-2 text-lg font-medium text-foreground/90 sm:text-xl"
              style={{ animationDelay: '200ms' }}
            >
              <Sparkles className="h-5 w-5 text-primary" />
              {profile.title || 'Développeur Full-Stack'}
            </p>

            <p
              className="animate-fade-in-up max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
              style={{ animationDelay: '260ms' }}
            >
              {profile.bio || 'Je conçois des applications web modernes, performantes et évolutives.'}
            </p>

            {profile.location && (
              <p className="animate-fade-in-up flex items-center gap-2 text-sm text-muted-foreground" style={{ animationDelay: '300ms' }}>
                <MapPin className="h-4 w-4" />
                {profile.location}
              </p>
            )}

            <div className="animate-fade-in-up flex flex-wrap items-center gap-3 pt-2" style={{ animationDelay: '340ms' }}>
              <Button size="lg" className="h-12 px-7 text-base shadow-lg shadow-primary/25" asChild>
                <Link to="/projects">
                  Voir mes projets
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              {activeCv && (
                <>
                  <Button variant="outline" size="lg" className="h-12 px-6 text-base" onClick={openCvInModal}>
                    <Eye className="mr-2 h-4 w-4" />
                    Voir CV
                  </Button>
                  <Button variant="ghost" size="lg" className="h-12 px-6 text-base" onClick={openCvInModal}>
                    <Download className="mr-2 h-4 w-4" />
                    Télécharger
                  </Button>
                </>
              )}
            </div>

            {socialLinks.length > 0 && (
              <div className="animate-fade-in-up flex items-center gap-2 pt-1" style={{ animationDelay: '400ms' }}>
                <span className="mr-1 text-sm text-muted-foreground">Suivez-moi</span>
                {socialLinks.slice(0, 4).map((link) => {
                  const Icon = socialIcons[link.icon || link.platform] || ExternalLink;
                  return (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full border border-border/60 bg-background/60 p-2.5 text-muted-foreground backdrop-blur transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary"
                      aria-label={link.platform}
                    >
                      <Icon className="h-5 w-5" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          <div className="animate-fade-in relative flex justify-center lg:justify-end" style={{ animationDelay: '180ms' }}>
            <div className="relative">
              <div className="absolute -inset-4 rounded-full bg-gradient-to-tr from-primary/30 via-cyan-400/20 to-fuchsia-500/30 blur-2xl" />
              <div className="absolute -inset-px rounded-full bg-gradient-to-tr from-primary/50 via-transparent to-cyan-400/50" />
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.user?.name || 'Portrait'}
                  fetchPriority="high"
                  decoding="async"
                  className="animate-float relative h-72 w-72 rounded-full object-cover ring-1 ring-white/10 shadow-2xl shadow-primary/20 sm:h-80 sm:w-80 md:h-[26rem] md:w-[26rem] lg:h-[30rem] lg:w-[30rem]"
                />
              ) : (
                <div className="animate-float relative flex h-72 w-72 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-cyan-500/20 ring-1 ring-white/10 shadow-2xl sm:h-80 sm:w-80 md:h-[26rem] md:w-[26rem] lg:h-[30rem] lg:w-[30rem]">
                  <span className="text-7xl font-semibold text-muted-foreground">
                    {profile.user?.name?.charAt(0) || 'J'}
                  </span>
                </div>
              )}
              <div className="absolute -bottom-2 left-6 rounded-2xl border bg-background/80 px-4 py-3 shadow-lg backdrop-blur sm:left-10">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Focus</p>
                <p className="text-sm font-semibold sm:text-base">Web moderne & performant</p>
              </div>
            </div>
          </div>
        </div>

        <div className="animate-fade-in-up mt-16 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6" style={{ animationDelay: '450ms' }}>
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="group rounded-2xl border border-border/60 bg-card/40 p-5 text-center backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:bg-card/70"
            >
              <div className="bg-gradient-to-r from-primary to-cyan-400 bg-clip-text text-3xl font-semibold text-transparent sm:text-4xl">
                {stat.value}
              </div>
              <div className="mt-1 text-sm font-medium text-muted-foreground sm:text-base">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      <CvReaderModal open={showCv} cv={activeCv || null} onOpenChange={setShowCv} />
    </section>
  );
}
