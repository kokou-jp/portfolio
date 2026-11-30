import { useState } from 'react';
import { ArrowRight, Download, Eye } from 'lucide-react';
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

  return (
    <section className="min-h-screen flex items-center">
      <div className="container mx-auto px-4 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <Badge
              variant="secondary"
              className="animate-fade-in-up text-xs font-medium"
              style={{ animationDelay: '60ms' }}
            >
              <span className="mr-2 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              {profile.availability_status || 'Disponible pour un projet'}
            </Badge>

            <h1
              className="animate-fade-in-up text-4xl font-extrabold tracking-tight md:text-5xl"
              style={{ animationDelay: '120ms' }}
            >
              Bonjour, je suis{' '}
              <span className="animate-shine bg-gradient-to-r from-primary via-cyan-500 to-fuchsia-500 bg-clip-text text-transparent">
                {profile.user?.name || 'Jean Paul'}
              </span>
              .
            </h1>

            <p className="animate-fade-in-up max-w-md text-xl text-muted-foreground" style={{ animationDelay: '200ms' }}>
              {profile.title || 'Développeur Full-Stack'}
              <br />
              {profile.bio || 'Je conçois des applications web modernes, performantes et évolutives.'}
            </p>

            <div className="animate-fade-in-up flex flex-wrap items-center gap-4 pt-2" style={{ animationDelay: '280ms' }}>
              <Button size="lg" asChild>
                <Link to="/projects">
                  Voir mes projets
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              {activeCv && (
                <>
                  <Button variant="outline" size="lg" onClick={openCvInModal}>
                    <Eye className="mr-2 h-4 w-4" />
                    Voir CV
                  </Button>
                  <Button variant="outline" size="lg" onClick={openCvInModal}>
                    <Download className="mr-2 h-4 w-4" />
                    Télécharger CV
                  </Button>
                </>
              )}
            </div>

            {socialLinks.length > 0 && (
              <div className="animate-fade-in-up flex items-center gap-3 pt-2" style={{ animationDelay: '350ms' }}>
                {socialLinks.slice(0, 4).map((link) => {
                  const Icon = socialIcons[link.icon || link.platform] || ExternalLink;
                  return (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={link.platform}
                    >
                      <Icon className="h-5 w-5" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          <div className="animate-fade-in flex justify-center lg:justify-end" style={{ animationDelay: '180ms' }}>
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.user?.name || 'Portrait'}
                className="animate-float h-48 w-48 rounded-full object-cover ring-4 ring-primary/20 shadow-2xl shadow-primary/20 md:h-64 md:w-64"
              />
            ) : (
              <div className="animate-float flex h-48 w-48 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-cyan-500/20 ring-4 ring-primary/20 shadow-2xl md:h-64 md:w-64">
                <span className="text-4xl font-bold text-muted-foreground">
                  {profile.user?.name?.charAt(0) || 'J'}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="animate-fade-in-up mt-16 grid grid-cols-3 gap-4 border-t border-border pt-8" style={{ animationDelay: '450ms' }}>
          {stats.map((stat) => (
            <div key={stat.label} className="group text-center transition-transform duration-300 hover:-translate-y-1">
              <div className="bg-gradient-to-r from-primary to-cyan-500 bg-clip-text text-2xl font-bold text-transparent">
                {stat.value}
              </div>
              <div className="text-sm text-muted-foreground">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      <CvReaderModal open={showCv} cv={activeCv || null} onOpenChange={setShowCv} />
    </section>
  );
}
