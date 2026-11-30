import { Component, Fragment, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  key: number;
}

/**
 * Dernière ligne de défense : si une extension du navigateur modifie le DOM
 * (traduction automatique par exemple), React peut échouer lors du commit.
 * On propose un remontage propre plutôt qu'une page blanche.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, key: 0 };

  static getDerivedStateFromError(): Partial<State> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Interface relancée après une erreur de rendu :', error, info.componentStack);
  }

  private reset = () => {
    this.setState((state) => ({ hasError: false, key: state.key + 1 }));
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-muted/40 p-6">
          <div className="max-w-md rounded-xl border bg-background p-8 text-center shadow-lg">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <h1 className="text-lg font-semibold">L’affichage a été interrompu</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Une extension du navigateur (traduction automatique) peut avoir modifié la page.
              Relancez l’interface pour reprendre là où vous étiez.
            </p>
            <Button className="mt-5" onClick={this.reset}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Relancer l’interface
            </Button>
          </div>
        </div>
      );
    }

    return <Fragment key={this.state.key}>{this.props.children}</Fragment>;
  }
}
