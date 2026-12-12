import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { clearUserCache } from "../services/api";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
    errorMessage: "",
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || "Une erreur inattendue est survenue.",
    };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("PeakPacker UI ErrorBoundary:", error, errorInfo);
  }

  private handleResetAndReload = () => {
    clearUserCache();
    window.location.assign("/");
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--bg-color)] text-[var(--text-color)] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[var(--surface-color)] border border-[var(--border-color)] rounded-3xl p-8 text-center shadow-xl flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center">
              <AlertTriangle size={28} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Oups, une erreur s&apos;est produite</h1>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              L&apos;affichage a rencontré un problème inattendu ({this.state.errorMessage}). Vous pouvez recharger l&apos;application en nettoyant le cache local.
            </p>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="mt-2 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[var(--color-primary)] text-white font-bold text-sm hover:brightness-110 transition-all"
            >
              <RefreshCw size={16} />
              Recharger PeakPacker
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
