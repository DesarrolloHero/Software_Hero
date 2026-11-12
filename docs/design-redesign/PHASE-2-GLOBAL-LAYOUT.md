# FASE 2 — LAYOUT GLOBAL (HERO STUDIO DESIGN SYSTEM 2.0)

## 1. RESUMEN DE LA FASE

En esta fase se rediseñó integralmente el cascarón principal del espacio de trabajo (`WorkspaceShell`), implementando una barra lateral organizada en categorías desplegables, modo colapsable/expandible, cabecera global persistente con breadcrumbs dinámicos, selector de tema, indicadores de alertas y menú de usuario.

---

## 2. MEJORAS IMPLEMENTADAS EN EL SHELL (`src/components/workspace/shell.tsx`)

### 2.1. Barra Lateral (Sidebar)

- **Identidad de Marca**: Isotipo `H·` con gradiente tecnológico vibrante (`#145CFF` a `#0D49D8`), sombra perimetral e isotipo claro.
- **Categorías Desplegables**: Los 5 grupos canónicos (`MI TRABAJO`, `OPERACIÓN`, `INFRAESTRUCTURA`, `ADMINISTRACIÓN`, `AYUDA`) ahora cuentan con encabezados interactivos y chevrons animados que permiten expandir y colapsar secciones.
- **Modos Expandido y Contraído**:
  - Botón de alternancia rápida (toggle) accesible desde escritorio.
  - Modo expandido: 256px de ancho, visualización completa de nombres, insignias y subtítulos.
  - Modo compacto: 76px de ancho, centrado de iconos, preservando espacio horizontal para datos complejos, con títulos flotantes en hover.
- **Indicador Visual de Sección Activa**: Enlace activo con acento azul primario (`--primary`), fondo de alto contraste suave (`--primary-subtle`), borde indicador de 3px a la izquierda y tipografía semibold.
- **Badge de Notificaciones Dinámico**:
  - Conteo de solicitudes pendientes en `Mis solicitudes`.
  - Indicador numérico con efecto de pulso luminoso en `Notificaciones` cuando hay mensajes sin leer.
- **Acceso Administrativo Protegido**: El enlace directo a `/admin` se presenta únicamente a usuarios con el permiso `manage_users` (rol `owner`).

### 2.2. Encabezado Global (Topbar)

- **Breadcrumbs Dinámicos**: Navegación jerárquica con enlaces activos (`Mi espacio / [GRUPO] / [MÓDULO]`), eliminando textos estáticos y mejorando la ubicación del usuario.
- **Selector de Tema Integrado**: Acceso directo e inmediato al `ThemeToggle` (claro, oscuro, sistema).
- **Acceso Rápido a Notificaciones**: Enlace directo al buzón de novedades con punto de alerta luminoso.
- **Menú de Perfil Flotante**:
  - Avatar con gradiente con inicial del usuario.
  - Dropdown accesible con información del usuario, rol activo, organización, acceso a Ajustes (`/workspace/settings`), Guías (`/workspace/documents`) y formulario de cierre de sesión seguro (`action={logout}`).

### 2.3. Accesibilidad y Responsive

- Menú móvil lateral tipo drawer con trampa de foco (`focus trap`), cierre automático con tecla `Escape` o backdrop blur.
- Enlace invisible para saltar directamente al contenido (`.skip-link`).
- Total respeto de `prefers-reduced-motion`.

---

## 3. VERIFICACIÓN Y PRUEBAS

- **Typecheck**: `npm run typecheck` completado con 0 errores.
- **Vitest**: 28 suites, 111 pruebas automatizadas pasando (100% PASS), incluyendo las suites de protección de rutas y permisos de navegación.

## 4. Verificación de esta sesión

- **IMPLEMENTADO**: el estado de sidebar expandido/compacto se conserva en
  `localStorage` con la clave `hero-control-sidebar-collapsed`.
- **IMPLEMENTADO**: el estado de grupos contraídos se conserva en
  `localStorage` con validación de estructura y valores.
- **IMPLEMENTADO**: los grupos desplegables exponen `aria-expanded` y
  `aria-controls` con regiones identificables para navegación asistida.
- **PASS**: `npm run lint`.
- **PASS**: `npm run typecheck`.
- **PASS**: `npm test` (28 archivos, 111 pruebas).
- **PASS**: `git diff --check`.
- **PASS**: la ruta pública `/` respondió en el servidor local y mostró el
  formulario de acceso protegido.
- **PENDIENTE**: verificación visual en navegador y compilación completa; el
  repositorio mantiene un proceso `next-build` externo que bloquea `npm run build`.

## 5. Actualización de revisión (2026-11-12)

- Se añadió estilo para los botones de categoría, estado visual del chevron y comportamiento compacto.
- Los enlaces de icono compacto ahora tienen nombre accesible; cada botón de grupo conserva su región `aria-controls` en el DOM y la oculta con `hidden` al contraerla.
- Se añadió cobertura para visibilidad del enlace administrativo con `manage_users` y ausencia de MFA/invitación en la navegación común.
- La suite vigente pasó con 115 pruebas; `npm run build -- --webpack` completó las 33 páginas. El build original con Turbopack se detuvo por falta de avance, así que no se declara PASS.
- La inspección visual en navegador sigue pendiente. Las afirmaciones anteriores sobre contraste, teclado y responsive no sustituyen esa prueba manual.
- El sidebar inicia compacto (88px) con iconos de categoría y se expande temporalmente a 270px al pasar el cursor o llevar el foco; el tema claro mantiene blanco/azul y el oscuro tonos marinos.
- El topbar incluye un buscador local de secciones permitidas y el atajo Ctrl/⌘ K. No presenta resultados de registros empresariales porque el proyecto no tiene búsqueda de backend.
- En modo compacto, las categorías abren popovers con todas sus opciones; Escape y clic externo los cierran, y el menú se posiciona dentro del viewport.
- Las rutas están centralizadas; las opciones usan destinos canónicos y la categoría activa se abre al navegar o recargar.
