import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Send, Mail, MapPin, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { SocialIcon } from '@/components/ui/social-icons';
import { useToast } from '@/hooks/use-toast';
import { contactService } from '@/services/api';
import { useQuery } from '@tanstack/react-query';
import { profileService } from '@/services/api';
import { dedupeSocialLinks } from '@/lib/social-links';

const contactSchema = z.object({
  name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  email: z.string().email('Email invalide'),
  subject: z.string().min(3, 'Le sujet doit contenir au moins 3 caractères'),
  message: z.string().min(10, 'Le message doit contenir au moins 10 caractères'),
});

type ContactFormData = z.infer<typeof contactSchema>;

export default function ContactSection() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const { data: profileRes } = useQuery({
    queryKey: ['profile'],
    queryFn: () => profileService.getPublicProfile(),
  });

  const { data: socialRes } = useQuery({
    queryKey: ['social-links'],
    queryFn: () => profileService.getSocialLinks(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
  });

  const onSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true);
    try {
      await contactService.sendMessage(data);
      toast({
        title: 'Message envoyé !',
        description: 'Votre message a bien été envoyé. Je vous répondrai rapidement.',
      });
      reset();
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error && 'errors' in error
          ? 'Veuillez vérifier les champs du formulaire.'
          : 'Une erreur est survenue. Veuillez réessayer.';
      toast({
        title: 'Erreur',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const profile = profileRes?.data;
  const socialLinks = dedupeSocialLinks((socialRes?.data || []).filter((l) => l.is_active));

  return (
    <section id="contact" className="py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-2">Contact</h2>
          <p className="text-muted-foreground">N'hésitez pas à me contacter pour toute collaboration ou question.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-5xl mx-auto">
          <div className="space-y-6">
            <h3 className="text-xl font-semibold">Coordonnées</h3>
            <div className="space-y-4">
              {profile?.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-primary" />
                  <span>{profile.phone}</span>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-primary" />
                <a
                  href={`mailto:${profile?.user?.email || 'contact@jeanpaul.dev'}`}
                  className="hover:text-primary transition-colors"
                >
                  {profile?.user?.email || 'contact@jeanpaul.dev'}
                </a>
              </div>
              {profile?.location && (
                <div className="flex items-center gap-3">
                  <MapPin className="h-5 w-5 text-primary" />
                  <span>{profile.location}</span>
                </div>
              )}
            </div>

            {socialLinks.length > 0 && (
              <div className="flex gap-3 pt-4">
                {socialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={link.platform}
                  >
                    <SocialIcon platform={link.platform} icon={link.icon} className="h-5 w-5" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nom</Label>
              <Input
                id="name"
                placeholder="Votre nom"
                {...register('name')}
                aria-invalid={errors.name ? 'true' : 'false'}
              />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="votre@email.com"
                {...register('email')}
                aria-invalid={errors.email ? 'true' : 'false'}
              />
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="subject">Sujet</Label>
              <Input
                id="subject"
                placeholder="Sujet de votre message"
                {...register('subject')}
                aria-invalid={errors.subject ? 'true' : 'false'}
              />
              {errors.subject && <p className="text-sm text-destructive">{errors.subject.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                placeholder="Votre message..."
                rows={5}
                {...register('message')}
                aria-invalid={errors.message ? 'true' : 'false'}
              />
              {errors.message && <p className="text-sm text-destructive">{errors.message.message}</p>}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Envoi...' : 'Envoyer le message'}
              {!isSubmitting && <Send className="ml-2 h-4 w-4" />}
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
