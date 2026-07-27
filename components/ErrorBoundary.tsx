"use client";

import React from "react";

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("CV Tailorer AI crashed:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface-light p-8 text-center dark:bg-surface-dark">
          <h1 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
            Something went wrong
          </h1>
          <p className="max-w-md text-sm text-neutral-500 dark:text-neutral-400">
            {this.state.message ?? "An unexpected error occurred."}
          </p>
          <button
            onClick={this.handleReset}
            className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white transition hover:bg-accent-hover"
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
