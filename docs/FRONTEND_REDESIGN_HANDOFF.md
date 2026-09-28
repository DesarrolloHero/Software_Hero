# HERO CONTROL — entrega del rediseño frontend

Fecha: 2026-09-28. Rama de trabajo: `integration/fase-1`.

## Alcance y estado

Se implementó una interfaz compartida de trabajo, navegación por permisos efectivos, diseño adaptable y recorridos locales para registrar recursos, reportar problemas, solicitar acceso y revisar decisiones.

**Los módulos operativos son FRONTEND FUNCIONAL CON MOCK o UI DE CONSULTA PREPARADA, según la tabla. No tienen INTEGRACIÓN COMPLETA.** La autenticación y MFA existentes conservan su backend y sus contratos. No se crearon endpoints operativos ni se modificaron los roles compartidos.

- En desarrollo con autenticación demo: fixtures explícitos y persistencia de trabajo ficticio en `sessionStorage`, separada por organización/usuario y versionada. Los cambios sobreviven a una recarga en la misma pestaña; no se comparten con otros usuarios, navegadores o dispositivos.
- En autenticación Supabase o producción: no se cargan fixtures operativos ni se habilitan escrituras locales. Se muestra que falta conectar la fuente operativa. Nunca se representa la falta de conexión como cero incidentes reales o sistemas saludables.
- El botón de reinicio solicita confirmación y solo reemplaza el espacio demo del usuario actual. No se guardan contraseñas, tokens ni objetos de identidad en el almacenamiento del frontend.
- Las decisiones demo no crean cuentas, cambian permisos ni conceden acceso. El owner puede recorrer ambas partes de una solicitud en su espacio ficticio; esto no modela la separación real entre solicitante y aprobador.

## Módulos entregados

Todos comparten carga, vacío, error de almacenamiento, falta de conexión y registro no encontrado. Los filtros distinguen una lista vacía de una búsqueda sin resultados.

| Módulo / objetivo                            | Funciones y componentes                                                                                                                                               | Datos necesarios / permiso actual                                                            | Estado y siguiente tarea                                                                                                        |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Mi panel: priorizar trabajo                  | Acciones, contadores enlazados, recursos con problemas, solicitudes, búsqueda de recursos, renovaciones registradas; `Workspace`                                      | Recursos, tickets, fechas; `view_dashboard`                                                  | Frontend funcional con mock. Conectar agregados autorizados; definir horizonte de renovaciones con backend.                     |
| Aplicaciones: encontrar herramientas         | Catálogo, búsqueda, filtros, detalle, URL validada, relaciones, alta y edición de metadatos, reporte y solicitud contextual; `Catalog`, `ResourceDetail`, `EntryForm` | Finalidad, entorno, responsable, URL y relaciones; `view_assets`, edición demo `edit_assets` | Frontend funcional con mock. Acordar ficha y DTO real, repositorio, relaciones y fuente de salud.                               |
| Reportar problema: registrar una necesidad   | Formulario validado, categoría, recurso, impacto, ID y fecha; `EntryForm`                                                                                             | Título, descripción, prioridad, recurso; demo con `view_dashboard`                           | Frontend funcional con mock. Definir permiso y POST real; adjuntos aún no implementados.                                        |
| Incidencias: seguir una solución             | Lista, filtros, asignación al usuario demo, comentarios, transición abierta → en atención → resuelta → cerrada, reapertura desde resuelta; `TicketDetail`             | Ticket e historial; lectura demo `view_dashboard`, gestión demo `edit_assets`                | Frontend funcional con mock. Acordar asignación real, visibilidad propia/equipo y máquina de estados del servidor.              |
| Mis solicitudes: pedir acceso                | Alta, seguimiento, comentarios y cancelación de solicitudes no terminales                                                                                             | Recurso, nivel solicitado, motivo y estado; demo `view_dashboard`                            | Frontend funcional con mock. Acordar endpoint y aislamiento por solicitante.                                                    |
| Aprobaciones: revisar decisiones             | Aprobar, rechazar o pedir información con motivo, historial y notificación local                                                                                      | Solicitudes del espacio demo; `manage_users` como restricción exclusivamente demo            | Frontend funcional con mock. Requiere permiso específico, separación de funciones, aprobador e impacto autorizados por backend. |
| Alertas: identificar problemas               | Lista derivada de recursos demo con estado degradado/offline/fallido y enlace a ficha                                                                                 | Recurso, estado y responsable; `view_audit`                                                  | Consulta mock. Sin monitoreo, severidad independiente ni asignación de alertas. Acordar API de alertas.                         |
| Inventario: organizar infraestructura        | Dominio/hosting/servidor/certificado, alta, edición de metadatos, búsqueda, filtros, detalle y CSV demo                                                               | Responsable, proveedor, entorno y renovación; `view_assets`, edición demo `edit_assets`      | Frontend funcional con mock. Conectar inventario aprobado; no ejecuta DNS ni comandos.                                          |
| Bases internas: conocer administración       | Vista separada, registro, edición de metadatos, clasificación, motor, estado de respaldo y restauración verificada                                                    | Base administrada por Hero; `view_assets`, edición demo `edit_assets`                        | Frontend funcional con mock. Faltan métricas reales, políticas de seguridad y relaciones completas.                             |
| Bases externas: conocer propiedad y acceso   | Vista separada, registro, organización propietaria, modo de acceso, dirección, última sincronización y autorización                                                   | Fuente administrada por un tercero; `view_assets`, edición demo `edit_assets`                | Frontend funcional con mock. Sin consulta de datos externos; conectar autorización y ejecuciones reales.                        |
| Respaldos: evaluar continuidad               | Catálogo y ficha de un ejemplo desconocido, distingue ejecución y restauración verificada                                                                             | Resultado, retención, fechas; lectura temporal `manage_users`                                | Consulta mock básica. No ejecuta/restaura respaldos. Acordar DTO y permiso específico.                                          |
| Despliegues: consultar publicaciones         | Catálogo reutilizable con vacío explícito                                                                                                                             | Versiones, resultados, duración y responsables; `view_audit`                                 | UI de consulta preparada, sin fuente ni registros inventados. Completar ficha con DTO aprobado.                                 |
| Usuarios y permisos: entender acceso         | Estado sin fuente y permisos efectivos de la sesión traducidos a español                                                                                              | Identidad existente y futura lista autorizada; `manage_users`                                | UI parcial. No ofrece altas ni cambios de rol ficticios. Falta endpoint de usuarios y flujo administrativo.                     |
| Proveedores: organizar contactos             | Alta, búsqueda, ficha, contacto y edición de metadatos                                                                                                                | Nombre, contacto, responsable y relaciones; `manage_users`                                   | Frontend funcional con mock. Conectar catálogo institucional.                                                                   |
| Costos y renovaciones: registrar compromisos | Alta de servicio, monto ingresado, moneda, periodicidad y renovación; sin totales que mezclen monedas                                                                 | Importes declarados, proveedor, responsable; `manage_users`                                  | Frontend funcional con mock básico. No hay precios inventados, pagos ni compras. Acordar permisos financieros y DTO.            |
| Integraciones: entender intercambio          | Registro, ficha, dirección y modo de acceso; datos desconocidos explícitos                                                                                            | Fuente, destino, propiedad y estado; lectura `view_assets`, edición demo `edit_assets`       | Frontend funcional con mock básico. Faltan API de ejecuciones, métricas y mapeo de entidades.                                   |
| Actividad: conocer cambios                   | Historial de altas, ediciones, decisiones y comentarios locales                                                                                                       | Eventos del adaptador; `view_audit`                                                          | Frontend funcional con mock; NO es auditoría del servidor. Acordar actor, resultado, paginación y filtros de API.               |
| Notificaciones: seguir novedades             | Abrir recurso, marcar una o todas como leídas                                                                                                                         | Eventos permitidos de esta pestaña; `view_dashboard`                                         | Frontend funcional con mock. Sin correo, push ni entrega multiusuario.                                                          |
| Guías y ayuda: orientar empleados            | Cinco procedimientos desplegables de uso                                                                                                                              | Texto local, sin datos sensibles; `view_dashboard`                                           | UI funcional. Ampliar con catálogo documental institucional y relaciones por recurso.                                           |

No se añadieron nuevos valores a `Permission`. Las asignaciones para módulos nuevos son exclusivamente una propuesta de demostración; no autorizan operaciones reales. El viewer puede reportar problemas y pedir acceso en su demo, pero no registrar/editar recursos, decidir aprobaciones ni cambiar el estado de incidencias.

## Arquitectura y archivos

- `src/lib/workspace/model.ts`: esquemas Zod propuestos de frontend, unión discriminada para bases internas/externas, módulos, estados, comprobación de visibilidad, enlaces permitidos y transiciones de tickets. No son contratos backend aprobados.
- `src/lib/workspace/fixtures.ts`: ejemplos ficticios. No incluye importes, supuestas fechas recientes de verificación ni infraestructura empresarial inventada.
- `src/lib/workspace/service.ts`: interfaz de adaptador y persistencia demo. Lectura validada; un guardado fallido no se anuncia como exitoso.
- `src/components/workspace/server-page.tsx`: usa la sesión y permisos efectivos existentes para proteger cada página.
- `src/components/workspace/workspace.tsx`: navegación, estado, recorridos y composición de módulos.
- `src/components/workspace/catalog.tsx`: búsqueda, filtros, fichas/listas, exportación CSV escapada y protección ante fórmulas.
- `src/components/workspace/details.tsx`: información, edición de metadatos y seguimiento de tickets.
- `src/components/workspace/forms.tsx`: altas tipadas y validadas.
- `src/components/workspace/ui.tsx`: iconos, campos, estados, fechas y diálogo nativo con Escape y foco modal.
- `src/app/workspace/[module]/page.tsx`, `loading.tsx`, `error.tsx`: rutas, carga y recuperación de errores. Las rutas desconocidas responden con la pantalla 404.
- `src/app/workspace.css`, `layout.tsx`: diseño adaptable, foco visible, navegación móvil, etiquetas legibles y tablas con desplazamiento horizontal localizado.
- Rutas existentes actualizadas: dashboard, assets, users, alerts, reports, backups, deployments, audit, admin y operations. Se conservan las restricciones especiales de operations y reports. La prueba técnica `/phase-one-check` continúa disponible fuera de la navegación diaria.
- Acceso y pantalla de permiso denegado: lenguaje orientado al empleado; conserva acciones de autenticación.

Dependencias: React, Next.js y Zod ya presentes. No se agregaron dependencias de ejecución. `agent-browser` se utilizó externamente para la verificación, sin incorporarlo a package.json.

## Contratos a coordinar con Santiago

Antes de conectar un módulo: aprobar DTO y validación runtime, alcance por organización, permisos específicos, campos opcionales/desconocidos, fechas UTC, paginación, filtros, errores y transiciones. Reutilizar los envelopes y convenciones existentes de identidad cuando corresponda.

Rutas propuestas (no implementadas):

| Módulo                            | Consultas propuestas                                              | Mutaciones por acordar                                          |
| --------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------- |
| Aplicaciones / activos            | `GET /api/v1/applications`, `GET /api/v1/assets`, detalles por ID | POST de alta y PATCH de metadatos                               |
| Incidencias                       | `GET /api/v1/incidents`, detalle e historial                      | Alta, comentario, asignación, transición validada               |
| Solicitudes / aprobaciones        | `GET /api/v1/requests`, `GET /api/v1/approvals`                   | Alta/cancelación, decisión con motivo e identidad del aprobador |
| Bases de datos                    | `GET /api/v1/databases?type=internal                              | external`, detalle, relaciones, respaldos y alertas             | Metadatos autorizados; nunca SQL ni credenciales |
| Integraciones externas            | `GET /api/v1/external-integrations`, detalle y `/:id/sync-runs`   | Metadatos; no ejecución arbitraria                              |
| Respaldos / despliegues / alertas | Colecciones y detalle bajo `/api/v1`                              | Fuera del alcance hasta aprobar los flujos                      |
| Proveedores / costos              | Colecciones y detalle bajo `/api/v1`                              | Alta/edición según permisos específicos                         |
| Usuarios / auditoría              | Listas autorizadas y paginadas                                    | Gestión de usuarios separada de identidad de la sesión          |
| Notificaciones                    | Bandeja por usuario                                               | Marcar lectura con autorización                                 |

No agregar fetch dentro de cada pantalla. Implementar un adaptador API detrás de la capa de servicios, traduciendo explícitamente los DTO aprobados al modelo de presentación si difieren. Eliminar el mock del recorrido real solo después de las pruebas conjuntas.

## Pruebas y evidencia

Pruebas automatizadas en `src/lib/workspace/workspace.test.ts`: fixtures válidos, metadatos obligatorios de bases externas, navegación por permisos, transiciones terminales, enlaces seguros, separación por usuario, rechazo de datos corruptos y propagación de errores de almacenamiento.

Verificaciones realizadas durante la entrega:

- Suite del proyecto: 30 pruebas aprobadas, 12 archivos.
- TypeScript, lint y compilación de producción: aprobados después de los últimos ajustes de código.
- Navegador: inicio de sesión demo, panel, alta de incidencia con ID, transición a en atención, solicitud de acceso, aprobación con motivo y persistencia después de recargar.
- Viewer: menú sin administración/aprobaciones; acceso directo a aprobaciones redirige a `/forbidden`; su espacio no contiene los tickets creados por owner.
- Móvil 390 × 844: panel sin desbordamiento horizontal; ancho de documento medido en 390 px, navegación plegable y botones visibles.
- Base externa: registro de organización propietaria, acceso de solo lectura, dirección de datos y edición del responsable comprobados en navegador.
- Teclado: Escape cierra ficha y navegación móvil; el foco regresa al botón Abrir menú. Consola sin nuevos errores en el recorrido final.

Limitaciones verificables: no se probaron credenciales reales ni MFA de Supabase, fuentes operativas, persistencia multiusuario, subida de capturas, correo o tareas reales de infraestructura. No se declara integración completa de módulos operativos.

## Cómo probar

En PowerShell, desde la raíz: `npm.cmd run dev`. Abrir `http://localhost:3000`.

Para utilizar exclusivamente la demostración local, iniciar el servidor de desarrollo con `AUTH_PROVIDER=demo` (por ejemplo, `$env:AUTH_PROVIDER = "demo"` en esa terminal). No cambiar esta opción en producción. Las cuentas de prueba existentes se mantienen en el módulo de sesión del proyecto.

Recorrido recomendado: Aplicaciones → ficha → Reportar problema → guardar → Incidencias → asignar/comentar/iniciar atención. Luego crear una solicitud → Aprobaciones (owner demo) → decidir con motivo → Mis solicitudes → recargar. En Bases de datos, cambiar entre Internas y Externas y revisar la propiedad y el acceso.

Siguiente tarea de integración: aprobar con Santiago el contrato de aplicaciones e incidencias y completar ese recorrido con datos persistidos, antes de habilitar más mutaciones reales.

## Ajuste de empresas y tema oscuro — 2026-09-28

- Bases internas separadas en Hero y Nimbo Producciones, con conteos y listas independientes. Las fuentes externas conservan su sección.
- Campo frontend `businessUnit: hero | nimbo` en bases internas; disponible al crear, consultar y editar. Los registros demo anteriores sin este campo se interpretan como Hero para conservar compatibilidad con su definición previa. Esto es una clasificación del inventario, no una nueva organización de autenticación ni una autorización cruzada.
- Nimbo inicia sin registros ficticios añadidos. El formulario preselecciona la empresa de la pestaña activa.
- Tema oscuro azul profundo con botones azules y acentos naranja, inspirado en la paleta provisional original del repositorio. No se presenta como manual de marca oficial.
- Verificación: TypeScript, lint y 31 pruebas aprobadas; navegador comprueba pestañas y alta de base interna Nimbo.
