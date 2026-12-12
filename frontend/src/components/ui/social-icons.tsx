import type { ElementType, SVGProps } from 'react';
import { Globe } from 'lucide-react';
import {
  siBehance,
  siBluesky,
  siDevdotto,
  siDiscord,
  siDribbble,
  siFacebook,
  siGithub,
  siGitlab,
  siInstagram,
  siMastodon,
  siMedium,
  siStackoverflow,
  siTelegram,
  siThreads,
  siTiktok,
  siWhatsapp,
  siX,
  siYoutube,
  type SimpleIcon as SimpleIconData,
} from 'simple-icons';

export type SocialIconProps = SVGProps<SVGSVGElement>;

type IconComponent = ElementType<SocialIconProps>;

/** Rendu monochrome d'une icône `simple-icons` (couleur héritée du texte). */
function SimpleIcon({ icon, ...props }: { icon: SimpleIconData } & SocialIconProps) {
  return (
    <svg role="img" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d={icon.path} />
    </svg>
  );
}

export function GithubIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siGithub} {...props} />;
}

export function GitlabIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siGitlab} {...props} />;
}

export function TwitterIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siX} {...props} />;
}

export function InstagramIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siInstagram} {...props} />;
}

export function FacebookIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siFacebook} {...props} />;
}

export function YoutubeIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siYoutube} {...props} />;
}

export function TiktokIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siTiktok} {...props} />;
}

export function WhatsappIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siWhatsapp} {...props} />;
}

export function TelegramIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siTelegram} {...props} />;
}

export function DiscordIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siDiscord} {...props} />;
}

export function DribbbleIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siDribbble} {...props} />;
}

export function BehanceIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siBehance} {...props} />;
}

export function StackoverflowIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siStackoverflow} {...props} />;
}

export function DevtoIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siDevdotto} {...props} />;
}

export function MediumIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siMedium} {...props} />;
}

export function ThreadsIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siThreads} {...props} />;
}

export function MastodonIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siMastodon} {...props} />;
}

export function BlueskyIcon(props: SocialIconProps) {
  return <SimpleIcon icon={siBluesky} {...props} />;
}

export function GlobeIcon(props: SocialIconProps) {
  return <Globe {...props} />;
}

/**
 * LinkedIn n'est plus distribué par `simple-icons` (retrait de la marque).
 * On conserve le tracé officiel pour ne pas casser les liens existants.
 */
export function LinkedinIcon(props: SocialIconProps) {
  return (
    <svg role="img" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.33-.025-3.036-1.828-3.036-1.831 0-2.115 1.424-2.115 2.945v5.66h-3.554V9h3.413v1.561h.047c.476-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.287zM5.337 7.433c-1.144 0-2.067-.922-2.067-2.065 0-1.14 2.07-1.14 2.07 0 1.143 2.065 0 2.065 0zm1.782 13.02H3.555V9h3.564v11.453zM22.222 0H1.778C.792 0 0 .773 0 1.728v20.544C0 23.227.792 24 1.778 24h20.444C23.208 24 24 23.227 24 22.272V1.728C24 .773 23.208 0 22.222 0z" />
    </svg>
  );
}

/**
 * Table de correspondance unique : plus de maps dupliquées dans le hero, le
 * footer et la section contact.
 */
export const socialIconComponents: Record<string, IconComponent> = {
  github: GithubIcon,
  gitlab: GitlabIcon,
  linkedin: LinkedinIcon,
  x: TwitterIcon,
  twitter: TwitterIcon,
  'twitter/x': TwitterIcon,
  instagram: InstagramIcon,
  facebook: FacebookIcon,
  youtube: YoutubeIcon,
  tiktok: TiktokIcon,
  whatsapp: WhatsappIcon,
  telegram: TelegramIcon,
  discord: DiscordIcon,
  dribbble: DribbbleIcon,
  behance: BehanceIcon,
  stackoverflow: StackoverflowIcon,
  devto: DevtoIcon,
  devdotto: DevtoIcon,
  medium: MediumIcon,
  threads: ThreadsIcon,
  mastodon: MastodonIcon,
  bluesky: BlueskyIcon,
  globe: GlobeIcon,
};

/** Retourne l'icône correspondant à une plateforme ou à un nom d'icône. */
export function getSocialIcon(key?: string | null): IconComponent {
  const normalized = (key || '').trim().toLowerCase();
  return socialIconComponents[normalized] || GlobeIcon;
}

/** Icône prête à l'emploi pour un lien social. */
export function SocialIcon({
  platform,
  icon,
  ...props
}: { platform?: string | null; icon?: string | null } & SocialIconProps) {
  const Icon = getSocialIcon(icon || platform);
  return <Icon {...props} />;
}
