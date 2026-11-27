import { Component, ErrorInfo, ReactNode } from "react";
import { ErrorFallback, type ErrorFallbackVariant } from "./ErrorFallback";
import { reportClientError, isChunkLoadError, handleChunkLoadError, forcePurgeAndReload } from "@/lib/error-reporter";

interface ErrorBoundaryProps {
  children: ReactNode;
  variant?: ErrorFallbackVariant;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  onReset?: () => void;
  showError?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });

    // Stale dynamic-import after a deploy: try a one-shot reload to fetch fresh chunks.
    // If reload actually fired, suppress reporting (page is going away). If it was blocked
    // by the cooldown, fall through so persistent chunk failures surface in the backend logs.
    if (isChunkLoadError(error)) {
      console.warn("[ErrorBoundary] Stale chunk detected; attempting reload");
      if (handleChunkLoadError()) return;
    }

    console.error("[ErrorBoundary] Uncaught error:", error);
    console.error("[ErrorBoundary] Component stack:", errorInfo.componentStack);
    console.error("[ErrorBoundary] Error details:", {
      name: error.name,
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
      url: typeof window !== "undefined" ? window.location.href : "unknown",
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "unknown",
    });

    reportClientError({
      kind: "react-boundary",
      message: error.message || error.name || "Unknown React error",
      stack: error.stack,
      componentStack: errorInfo.componentStack ?? undefined,
    });

    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  handleRetry = (): void => {
    // For stale-chunk errors, clearing state and re-rendering will re-trigger
    // the same failed dynamic import. Force a hard reload with a cache-bust
    // query string so the browser fetches fresh HTML and the new chunk hashes.
    if (isChunkLoadError(this.state.error) && typeof window !== "undefined") {
      // User explicitly clicked Retry — purge SW + caches so stale chunks can't
      // be served again, then hard-reload. Bypasses the auto-reload cooldown.
      forcePurgeAndReload();
      return;
    }

    this.setState({ hasError: false, error: null, errorInfo: null });

    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  handleGoHome = (): void => {
    // If we're recovering from a chunk-load error, do a hard navigation with
    // cache-bust so the home page also fetches fresh HTML/JS.
    if (isChunkLoadError(this.state.error) && typeof window !== "undefined") {
      forcePurgeAndReload("/");
      return;
    }
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <ErrorFallback
          variant={this.props.variant || "page"}
          error={this.state.error}
          onRetry={this.handleRetry}
          onGoHome={this.handleGoHome}
          showError={this.props.showError}
        />
      );
    }

    return this.props.children;
  }
}

export function withErrorBoundary<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, "children">
) {
  const displayName = WrappedComponent.displayName || WrappedComponent.name || "Component";

  const ComponentWithErrorBoundary = (props: P) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <WrappedComponent {...props} />
    </ErrorBoundary>
  );

  ComponentWithErrorBoundary.displayName = `withErrorBoundary(${displayName})`;

  return ComponentWithErrorBoundary;
}

export default ErrorBoundary;
