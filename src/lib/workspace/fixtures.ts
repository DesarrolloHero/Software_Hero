import { emptyData, type Resource, type WorkspaceData } from "./model";

// Deliberately fictitious: never loaded in Supabase mode.
const base = {
  description: "Ejemplo para explorar el frontend. No representa un recurso de Agencia Hero.",
  owner: "Equipo demo",
  status: "unknown",
  environment: "development",
  url: "",
  provider: "Sin registrar",
  relatedId: "",
  checkedAt: null,
  renewalAt: null,
  details: {},
} as const;
function resource(
  id: string,
  kind: Resource["kind"],
  name: string,
  extra: Partial<Resource> = {},
): Resource {
  return { ...base, id, kind, name, ...extra };
}
export function demoData(): WorkspaceData {
  return {
    ...emptyData(),
    resources: [
      resource("app-demo-1", "application", "Portal de equipo · Demo", {
        description:
          "Ejemplo de una herramienta interna. Abre su ficha para reportar un problema o solicitar acceso.",
        details: { Repositorio: "Sin registrar", "Último despliegue": "Sin información" },
      }),
      resource("app-demo-2", "application", "Sitio de eventos · Demo", {
        description: "Ejemplo de un sitio público con infraestructura relacionada.",
        status: "degraded",
      }),
      resource("domain-demo-1", "domain", "eventos.example.test", {
        relatedId: "app-demo-2",
        details: { Registrador: "Sin registrar", "Renovación automática": "Sin verificar" },
      }),
      resource("hosting-demo-1", "hosting", "Alojamiento de pruebas · Demo", {
        relatedId: "app-demo-2",
      }),
      resource("backup-demo-1", "backup", "Respaldo de ejemplo · Demo", {
        relatedId: "db-demo-1",
        details: {
          "Último respaldo": "Sin información",
          "Restauración verificada": "Sin verificar",
          Retención: "Sin registrar",
        },
      }),
      resource("integration-demo-1", "integration", "Conexión con proveedor · Demo", {
        relatedId: "db-demo-2",
        details: {
          Dirección: "Hacia Hero",
          "Último intento": "Sin información",
          Ejecuciones: "Sin registros de sincronización",
        },
      }),
      resource("client-demo-1", "client", "Cliente corporativo · Demo", {
        description: "Ejemplo ficticio de un cliente gestionado por el equipo.",
        owner: "Equipo de cuentas",
        provider: "Agencia Hero",
        details: { Contacto: "Sin registrar", Servicio: "Campaña de demostración" },
      }),
    ],
    databases: [
      {
        ...base,
        id: "db-demo-1",
        name: "Datos del portal · Demo",
        type: "internal",
        businessUnit: "hero",
        classification: "internal",
        engine: "PostgreSQL",
        relatedId: "app-demo-1",
        backupStatus: "unknown",
        restoredAt: null,
        details: {
          "Propietario institucional": "Agencia Hero · Ejemplo",
          Región: "Sin registrar",
          "Capacidad utilizada": "Sin información",
          RLS: "Sin verificar",
        },
      },
      {
        ...base,
        id: "db-demo-2",
        name: "Fuente del proveedor · Demo",
        type: "external",
        classification: "unknown",
        organization: "Proveedor de ejemplo",
        access: "read_only",
        direction: "inbound",
        authorizationExpiresAt: null,
        lastSyncAt: null,
        relatedId: "app-demo-2",
        details: { Frecuencia: "Sin acordar", "Responsable externo": "Sin registrar" },
      },
    ],
  };
}
