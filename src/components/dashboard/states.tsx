"use client";
import { Component, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
export function MissingInformation({ children }: { children: ReactNode }) {
  return (
    <p className="dashboard-missing">
      <strong>INFORMACIÓN NECESARIA</strong>
      <span>{children}</span>
    </p>
  );
}
export function RetryBlock({ message }: { message: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="dashboard-state" role="alert">
      <p>{message}</p>
      <button
        type="button"
        className="button-secondary"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        {pending ? "Consultando…" : "Reintentar"}
      </button>
    </div>
  );
}
export class WidgetBoundary extends Component<
  { children: ReactNode; title: string },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <section className="surface dashboard-section">
          <h2>{this.props.title}</h2>
          <p role="alert">No pudimos mostrar este bloque.</p>
          <button
            type="button"
            className="button-secondary"
            onClick={() => this.setState({ failed: false })}
          >
            Reintentar
          </button>
        </section>
      );
    return this.props.children;
  }
}
export function DashboardSkeleton() {
  return (
    <main
      className="hero-dashboard dashboard-loading"
      aria-busy="true"
      aria-label="Cargando Mi panel"
    >
      <span className="sr-only" role="status">
        Preparando tu espacio de trabajo
      </span>
      <div className="dashboard-skeleton dashboard-skeleton-heading" />
      <div className="dashboard-skeleton" />
      <div className="dashboard-grid">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="dashboard-skeleton" />
        ))}
      </div>
    </main>
  );
}
