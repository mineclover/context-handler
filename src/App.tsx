/**
 * App.tsx - Main application component for Claude Code Hooks Desktop App
 * Integrates the Dashboard and handles application-level state management
 */

import React, { useEffect, useState } from "react";
import Dashboard from "./components/Dashboard";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ThemeToggle } from "./components/ThemeToggle";

// Error Boundary Component
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends React.Component<
  React.PropsWithChildren<{}>,
  ErrorBoundaryState
> {
  constructor(props: React.PropsWithChildren<{}>) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Application error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background dark:bg-dark-background flex items-center justify-center">
          <div className="text-center max-w-md mx-auto">
            <div className="text-error-600 mb-4">
              <svg className="mx-auto h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.19 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-text-primary dark:text-dark-text-primary mb-2">
              Something went wrong
            </h1>
            <p className="text-text-secondary dark:text-dark-text-secondary mb-4">
              The application encountered an unexpected error. Please try refreshing the page.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-background dark:focus:ring-offset-dark-background"
            >
              Refresh Application
            </button>
            {this.state.error && (
              <details className="mt-4 text-left">
                <summary className="cursor-pointer text-text-muted dark:text-dark-text-muted text-sm">
                  Error Details
                </summary>
                <pre className="mt-2 p-2 bg-background-secondary dark:bg-dark-background-secondary rounded text-xs overflow-auto border border-border dark:border-dark-border">
                  {this.state.error.toString()}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Loading Component
const LoadingScreen: React.FC = () => (
  <div className="min-h-screen bg-background dark:bg-dark-background flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600 mx-auto"></div>
      <h2 className="mt-4 text-xl font-semibold text-text-primary dark:text-dark-text-primary">
        Loading Claude Code Hooks Monitor
      </h2>
      <p className="mt-2 text-text-secondary dark:text-dark-text-secondary">
        Initializing services and connecting to backend...
      </p>
    </div>
  </div>
);

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [initializationError, setInitializationError] = useState<string | null>(null);

  useEffect(() => {
    // Simulate initialization time and perform any necessary setup
    const initializeApp = async () => {
      try {
        // Add any app-level initialization here
        // For example, checking system requirements, setting up global error handlers, etc.

        // Initialize ConfigService first
        const { default: ConfigService } = await import('./services/ConfigService');
        await ConfigService.initialize();

        // Quick initialization for development
        await new Promise(resolve => setTimeout(resolve, 100));

        setIsLoading(false);
      } catch (error) {
        console.error('App initialization failed:', error);
        setInitializationError(
          error instanceof Error ? error.message : 'Failed to initialize application'
        );
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);

  // Global error handler for unhandled promise rejections
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled promise rejection:', event.reason);
      // You could show a toast notification here
    };

    const handleError = (event: ErrorEvent) => {
      console.error('Global error:', event.error);
      // You could show a toast notification here
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleError);
    };
  }, []);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (initializationError) {
    return (
      <div className="min-h-screen bg-background dark:bg-dark-background flex items-center justify-center">
        <div className="text-center max-w-md mx-auto">
          <div className="text-error-600 mb-4">
            <svg className="mx-auto h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.19 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-text-primary dark:text-dark-text-primary mb-2">
            Initialization Failed
          </h1>
          <p className="text-text-secondary dark:text-dark-text-secondary mb-4">
            {initializationError}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-background dark:focus:ring-offset-dark-background"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <ThemeProvider>
      <ErrorBoundary>
        <div className="App min-h-screen bg-background dark:bg-dark-background">
          {/* Theme toggle in the top-right corner */}
          <div className="fixed top-4 right-4 z-50">
            <ThemeToggle variant="minimal" size="md" />
          </div>
          <Dashboard />
        </div>
      </ErrorBoundary>
    </ThemeProvider>
  );
}

export default App;
