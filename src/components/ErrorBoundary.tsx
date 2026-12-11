import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Si è verificato un errore imprevisto.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      const isQuota = this.state.message.toLowerCase().includes('quota');
      return (
        <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-[#E7DFD1] rounded-3xl p-8 text-center space-y-5 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-[#FFF5F5] text-[#D9383A] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-semibold text-[#1B4332]">
                {isQuota ? 'Limite giornaliero raggiunto' : 'Qualcosa è andato storto'}
              </h1>
              <p className="text-sm text-[#5A645E] leading-relaxed">
                {isQuota
                  ? 'Il database ha raggiunto la quota giornaliera gratuita. Riprova domani oppure aggiorna il piano Firebase.'
                  : 'Non siamo riusciti a completare l’operazione. Ricarica la pagina per continuare.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] px-5 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Ricarica l’app
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
