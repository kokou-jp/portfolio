import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { usePageMeta } from '@/hooks/use-page-meta';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { authService } from '@/services/api';
import { ApiError } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export default function LoginPage() {
  usePageMeta({
    title: 'Connexion',
    description: 'Connectez-vous à l\'administration.',
  });

  const { toast } = useToast();
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSending, setForgotSending] = useState(false);

  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname || '/klouviAdmin';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, from, navigate]);

  if (isAuthenticated) {
    return null;
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotSending(true);
    try {
      await authService.forgotPassword(forgotEmail);
      toast({
        title: 'E-mail envoyé',
        description: 'Si cette adresse existe, un lien de réinitialisation vient de lui être envoyé.',
      });
      setShowForgot(false);
    } catch {
      toast({ title: 'Impossible d\'envoyer le lien.', variant: 'destructive' });
    } finally {
      setForgotSending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Une erreur est survenue.';
      toast({
        title: 'Connexion échouée',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Connexion</CardTitle>
          <CardDescription>Accédez à l'espace d'administration</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@portfolio.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Connexion...' : 'Se connecter'}
            </Button>
            <button
              type="button"
              onClick={() => {
                setForgotEmail(email);
                setShowForgot((value) => !value);
              }}
              className="w-full text-center text-sm text-muted-foreground hover:text-primary hover:underline"
            >
              Mot de passe oublié ?
            </button>
          </form>

          {showForgot && (
            <form onSubmit={handleForgotPassword} className="mt-4 space-y-3 border-t pt-4">
              <Label htmlFor="forgot-email">Votre adresse e-mail</Label>
              <Input
                id="forgot-email"
                type="email"
                required
                value={forgotEmail}
                onChange={(event) => setForgotEmail(event.target.value)}
                placeholder="vous@exemple.com"
              />
              <Button type="submit" variant="outline" className="w-full" disabled={forgotSending}>
                {forgotSending ? 'Envoi...' : 'Envoyer le lien de réinitialisation'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}


