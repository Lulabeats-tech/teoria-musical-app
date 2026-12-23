import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { stopAllAudio } from '../lib/audio';

export interface ErrorBoundaryProps {
  children: ReactNode;
  panelTitle?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Error inesperado al renderizar este panel.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[ErrorBoundary:${this.props.panelTitle ?? 'Panel'}]`, error, info.componentStack);
  }

  private handleReset = (): void => {
    stopAllAudio();
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="bg-surface border border-rose-500/35 rounded-xl p-6 text-center space-y-3 max-w-xl mx-auto my-4"
        >
          <div className="w-10 h-10 rounded-full bg-rose-500/12 text-rose-700 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-base font-semibold text-ink">
              {this.props.panelTitle
                ? `No se pudo cargar «${this.props.panelTitle}»`
                : 'Ocurrió un error en este panel'}
            </h3>
            <p className="text-xs text-muted leading-relaxed">
              Tus datos y progreso siguen a salvo. Podés reiniciar este módulo sin perder la sesión.
            </p>
            {this.state.errorMessage && (
              <p className="text-[11px] font-mono text-rose-700/90 bg-rose-500/5 border border-rose-500/20 rounded-lg px-3 py-1.5 break-words">
                {this.state.errorMessage}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reiniciar panel</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
