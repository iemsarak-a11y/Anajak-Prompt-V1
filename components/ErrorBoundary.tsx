// FIX: Switched to a namespace import for React. The default import was not resolving 
// `React.Component` correctly for this class component, leading to type errors.
import * as React from "react";

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    this.setState({ error, errorInfo });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-900 text-red-400 flex flex-col items-center justify-center p-4">
          <div className="bg-gray-800 border border-red-500/50 p-8 rounded-lg max-w-2xl w-full">
            <h1 className="text-2xl font-bold mb-4">Something went wrong.</h1>
            <p className="text-gray-300 mb-6">The application encountered a critical error and could not continue. Please try reloading the page. If the problem persists, check the browser console for more details.</p>
            <details className="bg-gray-900 p-4 rounded-md">
              <summary className="cursor-pointer font-mono text-sm text-gray-400">Error Details</summary>
              <pre className="mt-4 text-xs whitespace-pre-wrap break-all">
                {this.state.error?.toString()}
                {this.state.errorInfo?.componentStack}
              </pre>
            </details>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
