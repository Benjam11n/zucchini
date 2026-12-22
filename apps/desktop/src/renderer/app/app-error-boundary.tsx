import { Component } from "react";
import type { ReactNode } from "react";

import { AppErrorCard } from "./app-error-card";

interface AppErrorBoundaryProps {
  children: ReactNode;
  description: string;
  title: string;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  { hasError: boolean }
> {
  override state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  // oxlint-disable-next-line eslint/class-methods-use-this
  override componentDidCatch(error: unknown): void {
    console.error("Renderer error boundary caught an error.", error);
  }

  override render() {
    const { children, description, title } = this.props;

    return this.state.hasError ? (
      <AppErrorCard
        actionLabel="Reload app"
        description={description}
        onAction={() => window.location.reload()}
        title={title}
      />
    ) : (
      children
    );
  }
}
