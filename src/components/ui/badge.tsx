import type { ReactNode } from "react";

export type BadgeTone = "success" | "warning" | "danger" | "neutral" | "primary";

const toneMapping: Record<string, BadgeTone> = {
  active: "success",
  healthy: "success",
  online: "success",
  resolved: "success",
  approved: "success",
  completed: "success",
  allowed: "success",

  pending: "warning",
  in_progress: "warning",
  degraded: "warning",
  needs_info: "warning",
  open: "warning",

  failed: "danger",
  offline: "danger",
  rejected: "danger",
  critical: "danger",
  denied: "danger",
  inactive: "danger",

  unknown: "neutral",
  domain: "neutral",
  hosting: "neutral",
  server: "neutral",
  certificate: "neutral",

  application: "primary",
  database: "primary",
  deployment: "primary",
};

const defaultLabels: Record<string, string> = {
  active: "Activo",
  inactive: "Inactivo",
  healthy: "Operativo",
  degraded: "Degradado",
  offline: "Fuera de línea",
  pending: "Pendiente",
  in_progress: "En proceso",
  resolved: "Resuelto",
  completed: "Completado",
  approved: "Aprobado",
  rejected: "Rechazado",
  needs_info: "Requiere respuesta",
  open: "Abierto",
  failed: "Fallido",
  critical: "Crítico",
  unknown: "Sin verificar",
  allowed: "Permitido",
  denied: "Bloqueado",
};

export interface StatusBadgeProps {
  value: string;
  label?: string;
  tone?: BadgeTone;
  showDot?: boolean;
  className?: string;
  children?: ReactNode;
}

export function StatusBadge({
  value,
  label,
  tone,
  showDot = true,
  className = "",
  children,
}: StatusBadgeProps) {
  const resolvedTone = tone ?? toneMapping[value] ?? "neutral";
  const displayLabel = label ?? defaultLabels[value] ?? children ?? value;

  return (
    <span className={`hero-badge hero-badge-${resolvedTone} ${className}`}>
      {showDot && <span className="hero-badge-dot" aria-hidden="true" />}
      <span>{displayLabel}</span>
    </span>
  );
}
