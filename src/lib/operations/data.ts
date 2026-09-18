import "server-only";

export type DeploymentStatus = "Completado" | "Fallido" | "Registrado";

export const demoDeployments = [
  {
    id: "deploy-demo-001",
    application: "Aplicación HERO CONTROL",
    environment: "Desarrollo",
    version: "local-demo",
    status: "Completado" as DeploymentStatus,
    date: "2026-09-17 09:30",
    actor: "owner@agenciahero.test",
  },
  {
    id: "deploy-demo-002",
    application: "Sitio de demostración",
    environment: "Staging",
    version: "v0.2.0-demo",
    status: "Registrado" as DeploymentStatus,
    date: "Sin ejecutar",
    actor: "operator@agenciahero.test",
  },
];

export const demoAuditEvents = [
  {
    id: "audit-demo-001",
    action: "Inicio de sesión",
    actor: "owner@agenciahero.test",
    target: "Sesión local",
    date: "2026-09-17 09:28",
    severity: "Informativo",
  },
  {
    id: "audit-demo-002",
    action: "Consulta de inventario",
    actor: "viewer@agenciahero.test",
    target: "Activos demo",
    date: "2026-09-17 09:32",
    severity: "Informativo",
  },
];
