import { Component, type ErrorInfo, type ReactNode } from "react";
import { reportErrorBoundary } from "../../lib/errorReporter";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Page render failed:", error, info?.componentStack);
    reportErrorBoundary(error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#f4f4f4] px-5 text-center">
        <h1 className="text-2xl font-semibold text-mainGreen">
          This page could not load
        </h1>
        <p className="mt-2 max-w-md text-gray-600">
          Please try again. Your account data is still safe.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 rounded-lg bg-mainGreen px-5 py-3 font-semibold text-white"
        >
          Reload page
        </button>
      </main>
    );
  }
}
