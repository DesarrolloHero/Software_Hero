# Arquitectura — HERO CONTROL

## Estado

Arquitectura propuesta, pendiente de aprobación formal. El prompt maestro exige evaluar el stack y la estructura antes de continuar con la implementación.

## Alcance del MVP propuesto

HERO CONTROL será una plataforma web privada para inventariar dominios, proveedores de hosting, servidores, aplicaciones existentes, despliegues, certificados, referencias de secretos y eventos de auditoría.

Las aplicaciones existentes se registrarán y monitorearán; no se reescribirán, migrarán ni modificarán sin autorización explícita. El MVP no ejecutará cambios de DNS, reinicios de servidores ni despliegues automáticos.

## Stack en evaluación

| Área               | Propuesta                                                | Estado      |
| ------------------ | -------------------------------------------------------- | ----------- |
| Frontend y backend | Next.js App Router, React y TypeScript estricto          | Provisional |
| Base de datos      | PostgreSQL, posiblemente Supabase como proveedor         | Provisional |
| ORM                | Drizzle                                                  | Provisional |
| Autenticación      | Supabase Auth                                            | Provisional |
| Autorización       | RBAC, comprobaciones en servidor y RLS donde corresponda | Provisional |
| Interfaz           | Tailwind CSS y shadcn/ui                                 | Provisional |
| Validación         | Zod                                                      | Provisional |
| Testing            | Vitest y Playwright                                      | Provisional |
| Hosting            | Vercel como opción inicial                               | Provisional |
| CI/CD              | GitHub Actions                                           | Provisional |

No se instalarán tecnologías adicionales hasta aprobar esta propuesta y justificar cada dependencia.

## Estructura en evaluación

### Opción A — Monorepo

- `apps/control`: aplicación HERO CONTROL.
- `packages/ui`: componentes compartidos cuando exista una segunda aplicación real.
- `packages/config`: configuración compartida estrictamente necesaria.
- pnpm Workspaces y Turborepo.

Ventaja: prepara aplicaciones independientes y tareas compartidas. Riesgo: añade configuración y mantenimiento antes de demostrar que se necesitan varios paquetes.

### Opción B — Aplicación única

- Una aplicación Next.js.
- Separación interna por dominios (`src/features`, `src/server`, `src/components`, `src/lib`).

Ventaja: menor coste y mayor velocidad para un MVP de menos de un mes. Riesgo: una futura extracción a monorepo requerirá reorganización.

### Recomendación pendiente

Aprobar la aplicación única si durante el MVP solo existirá HERO CONTROL. Aprobar monorepo si ya está confirmada una segunda aplicación mantenida en el mismo repositorio durante el primer mes. Esta decisión debe registrarse en `docs/DECISIONS.md` antes de modificar la estructura actual.

## Capas propuestas

- `src/app`: rutas, layouts y composición de vistas.
- `src/features`: casos de uso por dominio.
- `src/server`: datos, autorización e integraciones de servidor.
- `src/components`: componentes reutilizables.
- `src/lib`: configuración, validadores y utilidades.
- `drizzle`: esquema y migraciones cuando el ORM sea aprobado.

## Entidades iniciales a validar

```mermaid
erDiagram
    ORGANIZATION ||--o{ MEMBERSHIP : contains
    USER ||--o{ MEMBERSHIP : has
    ROLE ||--o{ MEMBERSHIP : grants
    ORGANIZATION ||--o{ ASSET : owns
    ASSET ||--o{ DOMAIN : specializes
    ASSET ||--o{ HOSTING_ACCOUNT : specializes
    ASSET ||--o{ APPLICATION : specializes
    APPLICATION ||--o{ DEPLOYMENT : records
    ASSET ||--o{ CERTIFICATE : protects
    ORGANIZATION ||--o{ SECRET_REFERENCE : controls
    USER ||--o{ AUDIT_EVENT : performs
    ORGANIZATION ||--o{ AUDIT_EVENT : records
```

El modelo físico, índices, estados, relaciones y políticas RLS solo se definirán después de aprobar requisitos y permisos.

## Seguridad arquitectónica

- Las decisiones de autorización se ejecutarán en servidor; la interfaz no es un control de seguridad.
- Supabase Auth gestionará identidad si se aprueba el proveedor.
- RLS funcionará como defensa en profundidad, con pruebas para cada rol.
- Un gestor externo almacenará secretos; PostgreSQL solo guardará referencias y metadatos.
- Las acciones peligrosas quedarán deshabilitadas hasta definir controles, permisos y auditoría.

## Decisiones pendientes

- Aplicación única frente a monorepo.
- Proveedor definitivo de PostgreSQL, Auth, hosting y secretos.
- Roles, permisos, MFA, SSO y criterios de aceptación.
- RPO/RTO, backups, disponibilidad y monitoreo.
