# FASE 1 — DESIGN SYSTEM 2.0 (HERO STUDIO)

## 1. RESUMEN DE LA FASE

En esta fase se implementó la arquitectura fundacional de diseño para Agencia Hero Studio: tokens semánticos centralizados para Modo Claro y Modo Oscuro basados en la paleta oficial (Azul Eléctrico, Blanco y Azul Marino), sistema de tipografía, espaciado, radios y sombras, y la biblioteca de componentes atómicos del sistema.

---

## 2. TOKENS SEMÁNTICOS IMPLEMENTADOS (`src/styles/design-tokens.css`)

### 2.1. Modo Claro

- **Background Principal**: `#F4F7FC` (`--bg-app`)
- **Superficie (Cards/Panels)**: `#FFFFFF` (`--surface`)
- **Superficie Secundaria**: `#EDF3FC` (`--surface-secondary`)
- **Superficie Terciaria / Hover**: `#F0F5FC` (`--surface-hover`)
- **Color Primario (Azul Eléctrico)**: `#145CFF` (`--primary`)
- **Primario Hover**: `#0D49D8` (`--primary-hover`)
- **Primario Activo**: `#0A3BB5` (`--primary-active`)
- **Color Secundario**: `#78A9FF` (`--secondary`)
- **Texto Principal**: `#10213F` (`--text-primary`)
- **Texto Secundario (Muted)**: `#64748B` (`--text-secondary`)
- **Texto Terciario**: `#94A3B8` (`--text-tertiary`)
- **Bordes**: `#DFE8F7` (`--border`)
- **Bordes de Enfoque**: `#145CFF` (`--border-focus`)
- **Éxito (Success)**: `#16A36A` (`--success`) con fondo `rgba(22, 163, 106, 0.1)`
- **Alerta (Warning)**: `#E9A23B` (`--warning`) con fondo `rgba(233, 162, 59, 0.12)`
- **Peligro (Danger)**: `#E05252` (`--danger`) con fondo `rgba(224, 82, 82, 0.1)`
- **Sidebar Background (tema claro)**: `#FFFFFF` (`--sidebar-bg`)

Actualización del navbar (2026-11-12): el tema claro ahora usa un sidebar blanco con superficies azul pálido y estado activo azul; el tema oscuro conserva la base marino. Véase [PHASE-9-QA-REPORT.md](./PHASE-9-QA-REPORT.md).

- **Topbar Background**: `rgba(255, 255, 255, 0.82)` con backdrop blur
- **Sombras**:
  - `sm`: `0 1px 2px 0 rgba(16, 33, 63, 0.04)`
  - `md`: `0 4px 12px -2px rgba(16, 33, 63, 0.07)`
  - `lg`: `0 12px 28px -4px rgba(16, 33, 63, 0.1)`
  - `glow`: `0 0 24px 0 rgba(20, 92, 255, 0.18)`

### 2.2. Modo Oscuro

- **Background Principal**: `#071225` (`--bg-app`)
- **Superficie (Cards/Panels)**: `#101F38` (`--surface`)
- **Superficie Secundaria**: `#162945` (`--surface-secondary`)
- **Superficie Terciaria / Hover**: `#152745` (`--surface-hover`)
- **Color Primario (Azul Eléctrico Brillante)**: `#3285FF` (`--primary`)
- **Primario Hover**: `#5599FF` (`--primary-hover`)
- **Color Secundario**: `#78A9FF` (`--secondary`)
- **Texto Principal**: `#F1F5FF` (`--text-primary`)
- **Texto Secundario**: `#A7B5CA` (`--text-secondary`)
- **Texto Terciario**: `#6E829F` (`--text-tertiary`)
- **Bordes**: `#263C5D` (`--border`)
- **Bordes de Enfoque**: `#3285FF` (`--border-focus`)
- **Éxito (Success)**: `#36C98B` (`--success`) con fondo `rgba(54, 201, 139, 0.12)`
- **Alerta (Warning)**: `#F5B84B` (`--warning`) con fondo `rgba(245, 184, 75, 0.12)`
- **Peligro (Danger)**: `#FF7474` (`--danger`) con fondo `rgba(255, 116, 116, 0.14)`
- **Sidebar Background**: `#061122` (`--sidebar-bg`)
- **Topbar Background**: `rgba(16, 31, 56, 0.82)` con backdrop blur
- **Sombras / Iluminación perimetral**:
  - `sm`: `0 1px 2px 0 rgba(0, 0, 0, 0.25)`
  - `md`: `0 4px 14px -2px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.04)`
  - `lg`: `0 14px 30px -4px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.06)`
  - `glow`: `0 0 28px 0 rgba(50, 133, 255, 0.25)`

### 2.3. Radios y Escala de Elevación

- `--radius-xs`: `4px`, `--radius-sm`: `6px`, `--radius-md`: `10px`, `--radius-lg`: `14px`, `--radius-xl`: `20px`, `--radius-2xl`: `28px`, `--radius-full`: `9999px`.
- Escala z-index semántica (`--z-card`, `--z-topbar`, `--z-sidebar`, `--z-modal`, etc.).

---

## 3. BIBLIOTECA DE COMPONENTES ATÓMICOS (`src/components/ui/`)

Se creó la suite unificada de componentes requeridos:

1. **Botones (`button.tsx`)**:
   - `PrimaryButton`: Botón de acción principal con soporte de carga, iconos y hover elevado.
   - `SecondaryButton`: Botón secundario con elevación sutil y borde semántico.
   - `IconButton`: Botón compacto accesible con `aria-label` para acciones contextuales y barras de herramientas.
2. **Insignias de Estado (`badge.tsx`)**:
   - `StatusBadge`: Mapeo automático de estados del sistema (`healthy`, `degraded`, `pending`, `approved`, `rejected`, etc.) a tonos semánticos con punto indicador y tipografía calibrada.
3. **Estructura de Páginas (`page.tsx`)**:
   - `PageContainer`: Contenedor responsivo centrado (1440px max) con espaciado uniforme.
   - `PageHeader`: Encabezado unificado con breadcrumbs, kicker, título, descripción, badges y slot de acciones.
   - `SectionHeader`: Título y acciones para bloques y secciones internas.
   - `Breadcrumbs`: Navegación de migas de pan dinámica y accesible.
4. **Tarjetas de Estadísticas (`card.tsx`)**:
   - `StatCard`: Tarjeta de indicador numérico con etiqueta, icono temático, valor principal y variación/subtexto opcional.
5. **Tablas de Datos (`table.tsx`)**:
   - `DataTable`: Tabla tipada genérica con cabecera fija semántica, hover en filas, scroll horizontal protegido y estado vacío integrado.
6. **Búsqueda y Filtros (`search.tsx`)**:
   - `SearchInput`: Campo de búsqueda con icono Lucide y debounce.
   - `FilterBar`: Barra flexible para filtros segmentados, selectores y búsqueda.
7. **Modales y Diálogos (`modal.tsx`)**:
   - `Modal`: Ventana flotante con backdrop blur, trampa de foco y cierre accesible por Escape.
   - `ConfirmationDialog`: Diálogo preconfigurado para acciones críticas o destructivas.
8. **Estados Globales (`states.tsx`)**:
   - `EmptyState`: Estado vacío con ilustración/icono, explicación clara y botón de acción.
   - `LoadingState`: Spinner tecnológico con mensaje configurable.
   - `ErrorState`: Tarjeta de error con opción de reintento.
   - `Skeleton`: Efecto shimmer para carga progresiva de contenido.
9. **Navegación (`navigation.tsx`)**:
   - `Tabs`: Selector de pestañas accesible con contador y soporte para enlaces o botones.
   - `Pagination`: Controles de paginación previa/siguiente con desglose de registros.
10. **Formularios (`form.tsx`)**:
    - `FormField`: Campo de entrada con etiqueta accesible, indicador de obligatoriedad, mensaje de error y texto de ayuda.
11. **Notificaciones (`notification.tsx`)**:
    - `NotificationItem`: Tarjeta de notificación con icono de severidad, indicador de lectura y botón de marcado.
12. **Interacciones Contextuales (`tooltip.tsx`, `dropdown.tsx`)**:
    - `Tooltip`: Ayuda flotante ligera en hover o foco de teclado.
    - `DropdownMenu`: Menú desplegable flotante accesible para perfiles y acciones contextuales.

---

## 4. VERIFICACIÓN Y PRUEBAS

- **TypeScript**: `npm run typecheck` completado con 0 errores.
- **Vitest**: 28 suites de pruebas ejecutadas, 113 pruebas pasando (100% PASS).
- **Compatibilidad**: Integración fluida con componentes preexistentes mediante variables mapeadas (`--theme-*`, `--dash-*`).

## 5. Verificación de esta sesión

- **PASS**: `npm run typecheck`.
- **PASS**: `npm run lint`.
- **PASS**: `npm test` (28 archivos, 113 pruebas).
- **PASS**: llaves CSS balanceadas en `design-tokens.css` y `components.css`.
- **IMPLEMENTADO**: tokens explícitos de duración y transiciones reducidas para
  `prefers-reduced-motion`.
- **BLOCKED**: `npm run build`; Next.js detectó otro proceso `next-build` activo
  (`PID 82481`) y no permitió iniciar una segunda compilación.
- **PENDIENTE**: integración de los componentes exportados de `src/components/ui`
  en cada módulo y revisión visual en navegador para confirmar el alcance completo
  de la fase.
