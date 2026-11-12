# FASE 9 — INFORME QA INTEGRAL

Fecha: 2026-11-12 (America/Bogota)

## Resultados

| Comprobación                                      | Estado     | Evidencia                                                                                                                                                                                                           |
| ------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint                                            | PASS       | `npm run lint` terminó con código 0.                                                                                                                                                                                |
| TypeScript                                        | PASS       | `npm run typecheck` terminó con código 0 al ejecutarse secuencialmente. La primera ejecución paralela al build falló transitoriamente porque faltaba `.next/types/routes.js`.                                       |
| Pruebas automatizadas                             | PASS       | `npm test`: 28 archivos/suites, 117 pruebas aprobadas, incluida la cobertura de navegación, permisos, rutas y esquemas de tarifas/cotizaciones.                                                                     |
| Build de producción con Webpack                   | PASS       | `npm run build -- --webpack`: compilación, comprobación TypeScript, 33 páginas generadas y trazas finalizadas con el módulo de tarifario y cotización.                                                              |
| Build con Turbopack                               | BLOCKED    | `npm run build` permaneció en `Creating an optimized production build` / etapa `compile` durante más de tres minutos sin salida ni avance observable; se interrumpió. El build alternativo con Webpack sí completó. |
| Revisión visual en navegador                      | NOT TESTED | No se realizó recorrido visual ni se capturaron evidencias de pantalla en esta ejecución.                                                                                                                           |
| Todas las rutas con autenticación/permisos reales | NOT TESTED | El build incluyó las rutas, pero no se ejecutó un recorrido autenticado por roles ni se modificó configuración de seguridad.                                                                                        |
| Preferencias de tema persistidas en navegador     | NOT TESTED | Se inspeccionaron el selector, almacenamiento y script inicial; no se probó persistencia en navegador.                                                                                                              |
| Responsive y accesibilidad manual                 | NOT TESTED | No se ejecutaron pruebas manuales con viewport, teclado o lector de pantalla. La suite automatizada no equivale a esta validación.                                                                                  |
| Despliegue/aplicación de migración                | NOT TESTED | No se ejecutaron operaciones productivas ni se aplicó SQL.                                                                                                                                                          |

## Rutas incluidas en la compilación

El build de Next.js 16.3.5 generó `/`, `/accept-invite`, `/admin`, `/admin/overview`, `/admin/work`, `/alerts`, las rutas `/api/v1/*`, `/assets`, `/audit`, `/backups`, `/clients`, `/dashboard`, `/deployments`, `/forbidden`, `/mfa`, `/my-work`, `/notifications`, `/operations`, `/personnel`, `/phase-one-check`, `/providers`, `/reports`, `/settings`, `/users` y `/workspace/[module]`.

El build de rutas confirma compilación y generación, no la autorización efectiva ni la funcionalidad de cada interacción.

## Corrección de controles en dashboard y navbar

- Se quitó la búsqueda global de registros sin backend y se agregó un buscador de secciones que filtra destinos accesibles para la identidad actual.
- El sidebar inicia compacto con iconos de categoría y se expande temporalmente al pasar el cursor o llevar el foco; se retiró el botón de flecha.
- Al expandirse se muestran el nombre Agencia Hero Studio, la organización/espacio de trabajo, las categorías, sus opciones y el perfil con cierre de sesión.
- En modo compacto, cada categoría abre un popover con todos los destinos permitidos; se cierra con Escape, clic externo o al seleccionar una ruta, y se posiciona dentro del viewport.
- En modo expandido, las categorías funcionan como acordeones independientes con transición; la categoría de la ruta activa se muestra abierta automáticamente.
- Se centralizaron las rutas en `modulePaths`; Usuarios, Inventario, Clientes, Alertas y otras opciones enlazan a rutas canónicas. Las rutas dinámicas duplicadas redirigen al destino canónico.
- Se añadió `/workspace/pricing` para tarifario y cotizaciones demo. Los precios se ingresan manualmente, se separan por moneda y los borradores no se envían ni facturan.
- La navegación central conserva el scroll entre un encabezado fijo y el perfil/logout anclados abajo. El popover compacto se monta fuera del sidebar para evitar recortes por overflow.
- El topbar ofrece búsqueda de secciones en las pantallas que usan `WorkspaceShell`, con atajo Ctrl/⌘ K y destinos navegables.
- El menú `Crear` aparece solo cuando el servidor proporciona una acción marcada como creación.
- Notificaciones enlaza ahora a `/workspace/notifications`, que usa la autorización existente `view_dashboard`; antes apuntaba a un fragmento inexistente. No se modificó la política del servidor.
- `npm test -- src/components/dashboard/dashboard.test.tsx`: PASS, 5 pruebas.
- `npm test -- src/components/workspace/shell.test.tsx`: PASS, 6 pruebas.

## Ajuste de navegación accesible

- Se añadieron estilos de encabezado para las categorías del sidebar, en estados normal y compacto.
- Los botones de categoría compactos tienen `aria-label` y tooltip; el popover muestra cada destino con icono y nombre visible.
- Los paneles de categoría permanecen en el DOM y usan `aria-hidden`/`inert` junto con una transición de altura; el botón compacto solo declara `aria-controls` cuando el popover está presente.
- La búsqueda superior encuentra secciones accesibles, permite navegar con teclado y admite Ctrl/⌘ K; no consulta registros empresariales.
- La suite completa y el build de producción se ejecutaron después de estos cambios: PASS.
- Se verificó en la suite que el navbar inicia compacto, conserva categorías accesibles y no muestra destinos administrativos o de acceso fuera de los permisos existentes.
- Se verificó el renderizado de todos los destinos oficiales con permisos completos y el mapeo de rutas canónicas, incluyendo Mis solicitudes y Notificaciones.

## Observaciones pendientes

- El árbol ya contenía cambios funcionales además de estilos: el borrado de clientes fue sustituido por archivado y hay una migración SQL que modifica el resumen del dashboard. Esta verificación no aplicó la migración ni hizo una prueba de regresión manual para esas operaciones.
- Los reportes de fases 1–8 estaban presentes antes de esta ejecución. Las comprobaciones automatizadas actuales no validan cada afirmación visual de esos informes.
- La validación visual integral y las pruebas con cuentas de distintos roles quedan pendientes; no se marcan como PASS.
