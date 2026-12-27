import { StrictMode, Component, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Application render error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBF8F3] text-[#2E211C] flex flex-col items-center justify-center p-6 text-center font-sans font-medium text-base">
          <h1 className="font-serif font-bold text-3xl text-[#2E211C] mb-3 tracking-wide">
            Amour Essence
          </h1>
          <p className="text-base font-medium text-[#2E211C] max-w-md mb-6">
            Something interrupted loading this view. Please refresh to continue exploring our fragrances.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-3 rounded-full bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] font-semibold text-sm uppercase tracking-[0.04em] cursor-pointer transition-colors"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);
