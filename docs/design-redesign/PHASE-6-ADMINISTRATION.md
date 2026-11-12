# FASE 6 — ADMINISTRACIÓN Y AYUDA (HERO STUDIO DESIGN SYSTEM 2.0)

## 1. RESUMEN DE LA FASE

En esta fase se rediseñó la experiencia para todos los módulos de **ADMINISTRACIÓN** (`Clientes`, `Usuarios`, `Personal HERO y Nimbo`, `Proveedores`, `Costos y renovaciones`, `Actividad`) y **AYUDA** (`Guías y ayuda`, `Ajustes`), así como las vistas directivas de alto nivel (`/admin/overview`).

---

## 2. MODIFICACIONES Y REDISEÑO POR MÓDULO

### 2.1. Directorio de Clientes (`/clients`)

- **Organizaciones Segmentadas**: Pestañas de selección por empresa (`HERO`, `Nimbo`) con conteo dinámico.
- **Búsqueda Instantánea**: Búsqueda en vivo por nombre, identificación fiscal, ciudad, teléfono o dirección.
- **Acciones y Formularios Modales**: Modal accesible para creación y edición de clientes con validación y confirmación de archivado.
- **Tablas Unificadas**: Presentación en modo claro/oscuro con status badges semánticos (`Activo` en verde, `Inactivo` en rojo tenue).

### 2.2. Personal HERO y Nimbo (`/personnel`) y Proveedores (`/providers`)

- **Separación Institucional Clara**: Visualización segmentada por entidad corporativa respetando los permisos asignados (`view_personnel`, `manage_personnel`, `view_providers`, `manage_providers`).
- **Estados y Roles de Cargo**: Presentación limpia sin fugas de información sensible.

### 2.3. Costos y Renovaciones (`/workspace/costs`)

- Monitoreo de compromisos de suscripción, monedas (USD/COP) y fechas de renovación próximas.
- Indicador visual de proximidad de vencimiento con tonos semánticos.

### 2.7. Tarifario y cotización (`/workspace/pricing`)

- Nuevo módulo de Administración, visible con el permiso vigente `manage_users`, igual que Costos y renovaciones.
- Permite crear un tarifario con servicios, unidad de cobro, moneda y precio ingresados por el equipo; no incluye valores precargados.
- Permite preparar borradores por cliente, fecha de vigencia y cantidades, usando tarifas de una sola moneda. El subtotal se muestra sin impuestos.
- La información se guarda únicamente en `sessionStorage` de la demostración local. No se envían cotizaciones, no se generan facturas y no existe conexión con backend comercial.
- La autorización financiera específica y el contrato/API para datos reales siguen pendientes de definición.

### 2.4. Auditoría y Actividad (`/audit`)

- Trazabilidad de eventos cronológicos (usuario, acción, módulo, fecha y hora exacta).
- Formato de tabla accesible y búsqueda rápida.

### 2.5. Ajustes y Sistema de Temas (`/settings` y `/workspace/settings`)

- **Selector de Apariencia (`ThemeSettings`)**:
  - Tres tarjetas interactivas: `Automático` (sigue el sistema operativo), `Modo claro` y `Modo oscuro`.
  - Estados hover y seleccionado modernizados con halo azul primario (`--primary`), anillo perimetral y fondo de alto contraste.
  - Radio buttons con `accent-color: var(--primary)` e iconos temáticos (`◐`, `☀`, `☾`).

### 2.6. Vista Ejecutiva para Directores (`/admin/overview`)

- **Dashboard Directivo Migrado**:
  - Reemplazo del fondo oscuro fijo por variables semánticas `var(--bg-app)` y `var(--surface)`.
  - 5 tarjetas de KPI ejecutivas con tipografía `2.2rem` en negrita.
  - Barras de progreso de carga de trabajo con gradiente azul a verde esmeralda.
  - Lista de solicitudes prioritarias con enlaces directos y métricas de carga por empleado.

---

## 3. VERIFICACIÓN Y PRUEBAS

- **TypeScript**: `npm run typecheck` completado con 0 errores.
- **Vitest**: 28 suites, 111 pruebas automatizadas pasando (100% PASS), incluyendo contratos de proveedores, clientes, personal e identidad.
