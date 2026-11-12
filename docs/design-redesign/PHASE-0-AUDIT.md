# FASE 0 — AUDITORÍA DEL PROYECTO AGENCIA HERO STUDIO

## 1. RESUMEN EJECUTIVO

Este documento recopila la auditoría completa de arquitectura, navegación, componentes, sistema de estilos, temas, seguridad y pruebas de **Agencia Hero Studio (HERO CONTROL)** previa al inicio de la implementación del **Design System 2.0**.

---

## 2. ARQUITECTURA TÉCNICA Y STACK

- **Framework**: Next.js 16.3.5 (App Router, React Server Components + Client Components selectivos).
- **Librería UI**: React 19.2.8 / ReactDOM 19.2.8.
- **Tipado**: TypeScript 5 con configuración estricta (`tsconfig.json`).
- **Motor CSS**: Tailwind CSS v4 (`@tailwindcss/postcss`, `tailwindcss: ^4`) conviviendo con hojas de estilo CSS modulares y variables CSS personalizadas.
- **Base de Datos & Auth**: Supabase (`@supabase/supabase-js: ^2.116.0`, `@supabase/ssr: ^0.12.7`) con soporte dual: autenticación y datos reales Supabase con RLS en producción, y modo demostración local (`usesDemoAuth()`) para entornos de prueba sin conectividad externa.
- **Validación de esquemas**: Zod 4.6.5.
- **Testing**: Vitest 4.1.11 (28 suites, 117 pruebas automatizadas en la verificación final).
- **Linter**: ESLint 9 con `eslint-config-next`.
- **Formateador**: Prettier 3.9.8.

---

## 3. INVENTARIO COMPLETO DE RUTAS Y PÁGINAS

### 3.1. Acceso y Seguridad Especial

| Ruta               | Archivo Page                       | Función / Descripción                                                                                                                               |
| ------------------ | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                | `src/app/page.tsx`                 | Pantalla de inicio de sesión (`LoginForm`). Valida sesión existente; redirige a `/dashboard` si cuenta con AAL2 o a `/mfa` si falta segundo factor. |
| `/mfa`             | `src/app/mfa/page.tsx`             | Verificación y configuración de segundo factor TOTP MFA.                                                                                            |
| `/accept-invite`   | `src/app/accept-invite/page.tsx`   | Aceptación y configuración de contraseña para invitaciones de nuevos usuarios.                                                                      |
| `/forbidden`       | `src/app/forbidden/page.tsx`       | Pantalla de estado 403 (Acceso Denegado por falta de permisos).                                                                                     |
| `/phase-one-check` | `src/app/phase-one-check/page.tsx` | Pantalla de diagnóstico y verificación manual de permisos y roles del usuario activo.                                                               |

### 3.2. Espacio de Trabajo Central (MI TRABAJO)

| Ruta                       | Archivo Page                                                           | Función / Descripción                                                                                                                                                      |
| -------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/dashboard`               | `src/app/dashboard/page.tsx`                                           | Centro de mando de operaciones. Hero section, KPIs (Solicitudes enviadas, en proceso, debo responder, vencidas), gráfico de actividad, agenda, solicitudes y aprobaciones. |
| `/workspace/requests`      | `src/app/workspace/[module]/page.tsx` (despacha a `RequestsPage`)      | Gestión y seguimiento de solicitudes de acceso y servicio.                                                                                                                 |
| `/workspace/notifications` | `src/app/workspace/[module]/page.tsx` (despacha a `NotificationsPage`) | Centro de notificaciones operativas con filtros y marcado de lectura.                                                                                                      |
| `/notifications`           | `src/app/notifications/page.tsx`                                       | Ruta directa equivalente para notificaciones.                                                                                                                              |
| `/my-work`                 | `src/app/my-work/page.tsx`                                             | Vista de trabajo personal del empleado con calendario (`TeamCalendar`) y lista de tareas.                                                                                  |

### 3.3. Operación

| Ruta                            | Archivo Page                                                               | Función / Descripción                                                 |
| ------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `/workspace/applications`       | `src/app/workspace/[module]/page.tsx` (despacha a `WorkspacePage`)         | Catálogo y estado de aplicaciones internas y herramientas de equipo.  |
| `/workspace/incidents`          | `src/app/workspace/[module]/page.tsx` (despacha a `WorkspacePage`)         | Reporte y seguimiento de incidencias operativas.                      |
| `/workspace/approvals`          | `src/app/workspace/[module]/page.tsx` (despacha a `RequestsPage` filtrado) | Bandeja de solicitudes pendientes de aprobación para administradores. |
| `/alerts` / `/workspace/alerts` | `src/app/alerts/page.tsx`                                                  | Alertas operativas, tareas próximas a vencer e incidentes críticos.   |
| `/operations`                   | `src/app/operations/page.tsx`                                              | Panel operativo de alto nivel.                                        |

### 3.4. Infraestructura

| Ruta                                      | Archivo Page                                                       | Función / Descripción                                                                  |
| ----------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `/assets` / `/workspace/assets`           | `src/app/assets/page.tsx`                                          | Inventario de recursos tecnológicos: dominios, hosting, servidores y certificados SSL. |
| `/workspace/databases`                    | `src/app/workspace/[module]/page.tsx` (despacha a `WorkspacePage`) | Directorio de bases de datos internas (Hero, Nimbo) y externas.                        |
| `/backups` / `/workspace/backups`         | `src/app/backups/page.tsx`                                         | Historial y monitoreo de respaldos de sistemas y bases de datos.                       |
| `/deployments` / `/workspace/deployments` | `src/app/deployments/page.tsx`                                     | Historial de versiones publicadas y estado de despliegues web/infraestructura.         |
| `/workspace/integrations`                 | `src/app/workspace/[module]/page.tsx` (despacha a `WorkspacePage`) | Visualización de servicios y APIs integradas.                                          |

### 3.5. Administración

| Ruta                              | Archivo Page                                                       | Función / Descripción                                                                           |
| --------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `/clients` / `/workspace/clients` | `src/app/clients/page.tsx`                                         | Directorio comercial de clientes por organización (`ClientDirectory`), con búsqueda y filtrado. |
| `/users` / `/workspace/users`     | `src/app/users/page.tsx`                                           | Directorio y administración de usuarios, roles y accesos.                                       |
| `/personnel`                      | `src/app/personnel/page.tsx`                                       | Directorio de personal HERO y Nimbo Producciones (`PersonnelDirectory`).                        |
| `/providers`                      | `src/app/providers/page.tsx`                                       | Directorio de proveedores de servicios tecnológicos (`ProviderDirectory`).                      |
| `/workspace/costs`                | `src/app/workspace/[module]/page.tsx` (despacha a `WorkspacePage`) | Costos, suscripciones recurrentes y fechas de renovación.                                       |
| `/workspace/pricing`              | `src/app/workspace/[module]/page.tsx` (despacha a `WorkspacePage`) | Tarifario y borradores de cotización locales a la sesión demo.                                  |
| `/audit` / `/workspace/audit`     | `src/app/audit/page.tsx`                                           | Registro histórico de auditoría y trazabilidad de eventos del sistema.                          |
| `/admin`                          | `src/app/admin/page.tsx`                                           | Panel administrativo de alto nivel (exclusivo rol `owner`).                                     |
| `/admin/overview`                 | `src/app/admin/overview/page.tsx`                                  | Métricas ejecutivas y resultados de la empresa para directores.                                 |
| `/admin/work`                     | `src/app/admin/work/page.tsx`                                      | Asignación y administración centralizada de trabajo para directores.                            |
| `/reports`                        | `src/app/reports/page.tsx`                                         | Informes operativos.                                                                            |

### 3.6. Ayuda y Preferencias

| Ruta                                | Archivo Page                                                       | Función / Descripción                                             |
| ----------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------- |
| `/workspace/documents`              | `src/app/workspace/[module]/page.tsx` (despacha a `WorkspacePage`) | Guías de usuario, manuales de procedimientos y ayuda interactiva. |
| `/settings` / `/workspace/settings` | `src/app/settings/page.tsx`                                        | Configuración de cuenta y selector del sistema de temas.          |

---

## 4. AUDITORÍA DEL SISTEMA DE ESTILOS Y TEMAS ACTUAL

### 4.1. Diagnóstico de Fragmentación

Se detectó una arquitectura de estilos dividida en varias capas con inconsistencias y duplicidades:

1. **`globals.css` (602 líneas)**: Establece variables iniciales (`--deep-blue`, `--cyan`, `--orange`, etc.) y estilos de autenticación.
2. **`workspace.css` (2742 líneas)**: Aplica selectores `:root:root` con sobreescritura de especificidad, contiene definiciones duplicadas de variables `--theme-*` (línea 1186 y línea 2109) y un bloque de paleta nocturna desalineado con el modo claro.
3. **`dashboard.css` (944 líneas)**: Define variables de ámbito local `--dash-*` que requieren sincronización manual con el tema global.
4. **`work.css` (1018 líneas)**: Utiliza fallbacks con sintaxis heterogénea y sobreescrituras profundas para `[data-theme="light"] .work-page`.
5. **Módulos con colores oscuros hardcodeados**:
   - `src/app/backups/backups.css` (103 líneas): Fondo `#081526`, tarjetas `#142741`, texto fijo claro. **No soporta modo claro**.
   - `src/app/deployments/deployments.css` (174 líneas): Mismo problema, colores fijos oscuros. **No soporta modo claro**.
   - `src/app/deployments/deployments-form.css` (57 líneas): Formularios con fondo `#0e2138` fijo.
   - `src/app/admin/overview/overview.css` (203 líneas): Fondo `#081526` fijo. **No soporta modo claro**.
   - `src/components/requests/requests.css` (310 líneas): Mezcla variables y colores estáticos.

### 4.2. Mecanismo de Temas Actual

- Selector en `<html>`: Atributo `data-theme="light"` o `data-theme="dark"`, o ausencia del mismo para modo sistema con `@media (prefers-color-scheme: dark)`.
- Persistencia: `localStorage.getItem("hero-control-theme")`.
- Script antirreparpadeo: Ejecutado en `<head>` de `RootLayout` (`src/app/layout.tsx`).
- Componentes: `ThemeToggle` (`src/components/theme/theme-toggle.tsx`) y `ThemeSettings` (`src/components/theme/theme-settings.tsx`).

---

## 5. AUDITORÍA DE COMPONENTES UI Y NAVEGACIÓN

1. **`WorkspaceShell` (`src/components/workspace/shell.tsx`)**:
   - Layout global que envuelve el 90% de las páginas.
   - Sidebar actual con soporte colapsado/expandido (`workspace-shell-compact`).
   - Topbar con breadcrumb dinámico, ThemeToggle, enlace a notificaciones y avatar del usuario.
   - Salto de accesibilidad (`skip-link`) y soporte para teclado en móviles.
2. **Iconografía (`src/components/workspace/ui.tsx`)**:
   - Componente `Icon` con paths SVG vectoriales limpios definidos en un diccionario local (25 iconos).
3. **Componentes Atómicos (`src/components/workspace/ui.tsx`)**:
   - `Badge`: Mapeo de estados a clases CSS (`status-*`).
   - `Dialog`: Ventana modal accesible usando `<dialog>` nativo de HTML5 con backdrop y soporte de tecla Escape.
   - `EmptyState`: Contenedor para estados vacíos con icono, título y descripción.
4. **Formularios Modales (`src/components/workspace/forms.tsx`)**:
   - `EntryForm`: Creación y edición modal de recursos (aplicaciones, incidentes, solicitudes, activos, clientes, etc.).

---

## 6. AUDITORÍA DE SEGURIDAD, AUTENTICACIÓN Y ROLES

- **Roles soportados**:
  - `owner`: Control total administrativo y directivo. Acceso a `/admin`, `/admin/overview`, `/admin/work`.
  - `employee`: Operación cotidiana, creación de solicitudes, consulta de clientes, proveedores y tareas.
  - `operator`: Operación técnica.
  - `viewer`: Consulta controlada.
- **Permisos de autorización**: 17 permisos tipados en `src/contracts/identity.ts`:
  `manage_users`, `edit_assets`, `view_assets`, `view_audit`, `view_dashboard`, `view_providers`, `view_clients`, `view_deployments`, `manage_clients`, `manage_providers`, `view_personnel`, `manage_personnel`, `create_requests`, `view_calendar`, `view_tasks`, `update_own_tasks`, `view_notifications`.
- **MFA obligatorio**: Política de aseguramiento `assertAal2()` que exige TOTP verificado en producción antes de acceder a rutas protegidas.
- **Middleware Proxy (`proxy.ts`)**: Validación perimetral de cookies de sesión para todas las rutas operativas.

---

## 7. BASELINE DE CALIDAD Y PRUEBAS

Al inicio de la intervención se ejecutó la suite completa del proyecto con los siguientes resultados:

- **Typecheck (`npm run typecheck`)**: PASS (0 errores).
- **Linter (`npm run lint`)**: PASS (0 errores).
- **Pruebas Automatizadas (`npm test`)**: PASS (28 suites, 117 pruebas pasando, 0 fallos).

---

## 8. PLAN DE IMPLEMENTACIÓN POR FASES

- **FASE 1 — Design System**: Centralización de tokens de color (Azul Eléctrico `#145CFF`, Blanco `#FFFFFF`, Azul Marino `#10213F`, etc.), tipografía, espaciado, radios, sombras suaves y componentes básicos unificados.
- **FASE 2 — Layout Global**: Rediseño del `WorkspaceShell`, Sidebar con categorías desplegables, Header global con breadcrumbs dinámicos y perfil interactivo.
- **FASE 3 — Dashboard**: Rediseño integral de `/dashboard` con bienvenida tecnológica, Hero Section, indicadores limpios, agenda, solicitudes y widgets sin datos inventados.
- **FASE 4 — Mi Trabajo y Operación**: Rediseño de solicitudes, notificaciones, aplicaciones, incidencias, aprobaciones y alertas.
- **FASE 5 — Infraestructura**: Rediseño de inventario, bases de datos, respaldos, despliegues e integraciones eliminando colores oscuros hardcodeados y adoptando el sistema de temas.
- **FASE 6 — Administración y Ayuda**: Rediseño de clientes, usuarios, personal HERO/Nimbo, proveedores, costos, auditoría, guías y ajustes.
- **FASE 7 — Autenticación y Pantallas Especiales**: Rediseño elegante de login, MFA, invitaciones, página 403 y chequeos de permisos respetando su seguridad estricta.
- **FASE 8 — Animaciones y Responsive**: Optimización de microinteracciones, transiciones suaves y validación en desktop, laptop, tablet y móvil.
- **FASE 9 — QA Integral**: Ejecución de build, typecheck, lint, pruebas de regresión y entrega del reporte final.

## 9. CONTRASTE DEL ESTADO ACTUAL DEL REPOSITORIO (2026-11-12)

Al retomar la auditoría, el árbol de trabajo ya contenía cambios sin commit en estilos globales, `WorkspaceShell`, componentes UI, contratos de clientes, el servicio del dashboard y una migración SQL. Se conservaron esos cambios y se contrastaron las rutas con `src/app/**/page.tsx` y `src/app/workspace/[module]/page.tsx`.

Precisiones verificadas:

- La ruta real del directorio de usuarios es `/users`; el enrutador de módulos también publica `/workspace/users`.
- Hay rutas directas además de las rutas de módulos: `/notifications`, `/my-work`, `/operations`, `/reports`, `/assets`, `/backups`, `/deployments`, `/clients` y `/audit`. Algunas rutas `/workspace/*` se despachan desde el segmento dinámico y otras redirigen a páginas directas.
- El `WorkspaceShell` filtra entradas con `canView(...)`; el enlace `/admin` usa `manage_users`. Los controles de acceso de servidor permanecen en `src/server/auth/current.ts` y las páginas/acciones correspondientes.
- No existe búsqueda global de registros empresariales. El navbar incorpora búsqueda de secciones que filtra destinos ya autorizados; no consulta entidades ni datos del backend. La búsqueda de recursos en `Workspace` permanece limitada a datos locales de demostración.
- El tema tiene preferencias `system`, `light` y `dark`, almacenamiento local y un script raíz `beforeInteractive`. Se leyó la referencia local de Next.js 16.3.5 para `next/script` y CLI antes de verificar/build.
- `npm run lint`, `npm test` y `npm run typecheck` pasaron en la verificación actual. El primer typecheck se ejecutó simultáneamente al build de Turbopack y falló por un archivo de tipos de ruta temporalmente ausente; ejecutado de nuevo de forma secuencial pasó.
- No se hizo inspección visual en navegador ni recorrido manual de todas las rutas en esta ejecución. Las declaraciones de contraste, interacción y responsive de fases anteriores requieren esa revisión antes de considerarlas aceptación visual.

La auditoría no autoriza cambios de contratos ni despliegues de migraciones. En el árbol preexistente se encontró `archiveClientAction` en lugar de la acción de borrado y una migración para el resumen del dashboard. Se documentan como cambios de comportamiento/backend presentes en el árbol de trabajo; su revisión funcional y cualquier aplicación de la migración quedan fuera de esta verificación visual.
