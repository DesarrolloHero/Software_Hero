import type { ReactNode } from "react";
import { Icon } from "@/components/workspace/ui";
import { PrimaryButton } from "./button";

export interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  icon?: string;
  action?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon = "inbox",
  action,
  actionLabel,
  onAction,
  className = "",
}: EmptyStateProps) {
  return (
    <div className={`hero-state-container ${className}`}>
      <div className="hero-state-icon">
        <Icon name={icon} size={26} />
      </div>
      <h3 className="hero-state-title">{title}</h3>
      {description && <p className="hero-state-description">{description}</p>}
      {action ? (
        action
      ) : actionLabel && onAction ? (
        <PrimaryButton onClick={onAction}>{actionLabel}</PrimaryButton>
      ) : null}
    </div>
  );
}

export interface LoadingStateProps {
  message?: string;
  className?: string;
}

export function LoadingState({
  message = "Cargando información...",
  className = "",
}: LoadingStateProps) {
  return (
    <div className={`hero-state-container ${className}`} style={{ borderStyle: "solid" }}>
      <div className="hero-state-icon" style={{ animation: "spin 1s linear infinite" }}>
        <Icon name="clock" size={24} />
      </div>
      <p className="hero-state-description" style={{ fontWeight: 500 }}>
        {message}
      </p>
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = "Ocurrió un error",
  message,
  onRetry,
  className = "",
}: ErrorStateProps) {
  return (
    <div
      className={`hero-state-container ${className}`}
      style={{ borderColor: "var(--danger-border)", background: "var(--danger-bg)" }}
    >
      <div className="hero-state-icon" style={{ color: "var(--danger)" }}>
        <Icon name="flag" size={24} />
      </div>
      <h3 className="hero-state-title" style={{ color: "var(--danger-text)" }}>
        {title}
      </h3>
      <p className="hero-state-description">{message}</p>
      {onRetry && (
        <PrimaryButton onClick={onRetry} className="hero-btn-danger">
          Reintentar
        </PrimaryButton>
      )}
    </div>
  );
}

export interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  borderRadius?: string;
  className?: string;
}

export function Skeleton({
  width = "100%",
  height = 20,
  borderRadius,
  className = "",
}: SkeletonProps) {
  return (
    <div
      className={`hero-skeleton ${className}`}
      style={{
        width: typeof width === "number" ? `${width}px` : width,
        height: typeof height === "number" ? `${height}px` : height,
        borderRadius,
      }}
      aria-hidden="true"
    />
  );
}
