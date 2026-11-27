import { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { reportClientError, isChunkLoadError, handleChunkLoadError, forcePurgeAndReload } from "@/lib/error-reporter";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class RouteErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });

    // Stale dynamic-import after a deploy: try a one-shot reload to fetch fresh chunks.
    // If reload actually fired, suppress reporting (page is going away). If it was blocked
    // by the cooldown, fall through so persistent chunk failures surface in the backend logs.
    if (isChunkLoadError(error)) {
      console.warn("[RouteErrorBoundary] Stale chunk detected; attempting reload");
      if (handleChunkLoadError()) return;
    }

    console.error("[RouteErrorBoundary] Uncaught error:", error);
    console.error("[RouteErrorBoundary] Component stack:", errorInfo.componentStack);
    console.error("[RouteErrorBoundary] Error details:", {
      name: error.name,
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
      url: window.location.href,
    });

    reportClientError({
      kind: "route-boundary",
      message: error.message || error.name || "Unknown route error",
      stack: error.stack,
      componentStack: errorInfo.componentStack ?? undefined,
    });
  }

  handleRetry = (): void => {
    // Stale-chunk errors need a hard reload + cache-bust; clearing state would
    // just re-trigger the same failed dynamic import.
    if (isChunkLoadError(this.state.error) && typeof window !== "undefined") {
      // User explicitly clicked Retry — purge SW + caches so stale chunks can't
      // be served again, then hard-reload. Bypasses the auto-reload cooldown.
      forcePurgeAndReload();
      return;
    }
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  handleGoHome = (): void => {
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

      const isChunk = isChunkLoadError(this.state.error);

      if (isChunk) {
        return (
          <div
            className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-900 via-gray-800 to-black"
            data-testid="error-boundary-container"
          >
            <Card className="w-full max-w-md bg-white/10 backdrop-blur border-white/10 text-center">
              <CardHeader className="pb-2">
                <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                  <RefreshCw className="w-7 h-7 text-[#C8A661]" />
                </div>
                <h1 className="text-xl font-bold text-white" data-testid="text-error-title">
                  App was just updated
                </h1>
                <p className="text-white/60 text-sm mt-1" data-testid="text-error-description">
                  A new version of WashBizHub is available. Reload to get the latest.
                </p>
              </CardHeader>
              <CardFooter className="justify-center gap-3 pt-0">
                <Button
                  onClick={this.handleRetry}
                  className="gap-2 bg-[#C8A661] hover:bg-[#b8964f] text-[#0A1628]"
                  data-testid="button-retry"
                >
                  <RefreshCw className="w-4 h-4" />
                  Reload now
                </Button>
              </CardFooter>
            </Card>
          </div>
        );
      }

      return (
        <div 
          className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-900 via-gray-800 to-black"
          data-testid="error-boundary-container"
        >
          <Card className="w-full max-w-lg bg-white/10 backdrop-blur border-white/10">
            <CardHeader className="text-center pb-2">
              <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center">
                <AlertTriangle className="w-8 h-8 text-gold-500" />
              </div>
              <h1 
                className="text-2xl font-bold text-white"
                data-testid="text-error-title"
              >
                Something went wrong
              </h1>
              <p 
                className="text-white/70 text-sm mt-2"
                data-testid="text-error-description"
              >
                We encountered an unexpected error. Our team has been notified and is working on a fix.
              </p>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="bg-white/5 rounded-lg p-4 border border-white/10">
                <p className="text-xs text-white/50 uppercase tracking-wider mb-1">Error Details</p>
                <p 
                  className="text-sm text-white/80 font-mono break-words"
                  data-testid="text-error-message"
                >
                  {this.state.error?.message || "An unknown error occurred"}
                </p>
              </div>

              {this.state.error?.name && (
                <div className="flex items-center gap-2 text-xs text-white/50">
                  <span className="px-2 py-1 bg-white/10 rounded text-teal-400 font-medium">
                    {this.state.error.name}
                  </span>
                  <span>at {new Date().toLocaleTimeString()}</span>
                </div>
              )}
            </CardContent>

            <CardFooter className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                onClick={this.handleRetry}
                variant="outline"
                className="w-full sm:w-auto gap-2 border-teal-400/50 text-teal-400 hover:bg-teal-400/10"
                data-testid="button-retry"
              >
                <RefreshCw className="w-4 h-4" />
                Try Again
              </Button>
              <Button
                onClick={this.handleGoHome}
                className="w-full sm:w-auto gap-2 bg-gold-500 hover:bg-gold-600 text-white border-gold-600"
                data-testid="button-go-home"
              >
                <Home className="w-4 h-4" />
                Go Home
              </Button>
            </CardFooter>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

export default RouteErrorBoundary;
