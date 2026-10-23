# Mis solicitudes — auditoría e implementación

Fecha: 2026-10-02. Alcance exclusivo: solicitudes y su consumidor Mi panel. Se preservan cambios locales previos.

## Auditoría antes de implementar

- Ruta actual `/workspace/requests`, WorkspacePage/Workspace, sidebar por `view_dashboard`. Tickets de demostración en sessionStorage; no persistencia operacional.
- Ticket es propuesta frontend, compartido con incidencias: prioridades low/medium/high/critical; estados open/in_progress/resolved/closed/pending/approved/rejected/cancelled/needs_info. Se reutilizarán sus valores, añadiendo draft y under_review al esquema compartido; asignado/sin asignar será relación, no otro estado duplicado. Open significa enviada, resolved completada, pending pendiente de aprobación.
- Supabase real: profiles/auth.users, memberships/organizations, role_permissions, personnel_employees. No FK cuenta–empleado. No crear otra tabla de personas ni inferir identidad por nombre/correo. Referencias operativas por user_id/membresía real; vínculo laboral queda pendiente.
- Autorización: requireEffectivePermission/requireOrganizationPermission, AAL2, permisos efectivos y RLS. Roles owner/operator/viewer. No permisos de solicitudes. No interpretar manage_users como gestión de solicitudes.
- No tablas/servicios reales de clientes, proyectos, eventos, solicitudes, comentarios, archivos, notificaciones o aprobaciones. audit_events existe para auth; no lectura operativa segura. Se necesita historial propio inmutable de solicitud, con auditoría crítica en la misma transacción.
- No almacenamiento oficial de adjuntos. No cargar archivos a rutas públicas ni fingir almacenamiento. Preparar contrato y estado visible pendiente.
- Componentes reutilizables: WorkspaceShell, Dialog, Icon, Badge; diseño navy/naranja. Next 16.3.5, React 19, Zod 4, Vitest. Server Actions y capa de servicios; no HTTP interno.

## Plan y decisiones

1. Migración aditiva, sin aplicar al Supabase remoto desde esta sesión: catálogo configurable sin categorías/personas sembradas, destinatarios por categoría ligados a membresías existentes, solicitudes, comentarios, historial e idempotencia.
2. Cuatro permisos mínimos en contrato existente: create_requests (crear/propios), manage_requests (operar asignadas/cola autorizada), assign_requests (además relación de líder de categoría), view_all_requests (solo solicitudes cuya visibilidad permita equipo). No roles nuevos. Creación para roles existentes; permisos elevados sin grants predeterminados.
3. RPC PostgreSQL transaccional como única vía de mutación; valida sesión AAL2, perfil/membresía, organización, permisos, relaciones, catálogo, campos, versiones, estado y responsable elegible. Advisory lock de idempotencia y row lock para concurrencia.
4. Lecturas con RLS, filtros/paginación en servidor, listado sin comentarios/historial. Capacidad de lectura global nunca abre borradores ni solicitudes privadas de otros. Categorización y acceso de equipo configurables, predeterminado participantes.
5. UI completa de listado, pestañas autorizadas, formulario breve tras catálogo, borradores, detalle, acciones, comentarios, historial, fechas y confirmaciones. Sin simulación de éxito. Catálogo/migración ausentes se explican en su espacio.
6. Reapertura y cancelación parametrizadas por categoría, sin inventar ventanas temporales. Aprobación formal fuera de alcance: no aprobar/rechazar desde esta UI. Notificaciones/adjuntos/relaciones ausentes se documentan.
7. Conectar Mi panel a la misma fuente sin duplicar registros. Mantener fuentes pendientes si migración no está instalada.
8. Probar SQL real con PostgreSQL embebido PGlite (una dependencia de desarrollo; documentación https://pglite.dev/docs/), además de UI/servicios. No equivale a una prueba remota de Supabase ni a dos conexiones concurrentes independientes.

## INFORMACIÓN NECESARIA

### Catálogo y formularios

INFORMACIÓN NECESARIA: categorías/subtipos oficiales, orden, área receptora y campos específicos.
POR QUÉ: clasificar sin inventar estructura institucional.
AFECTA: Nueva solicitud, filtros y enrutamiento.
QUIÉN DEBERÍA CONFIRMARLO: Operaciones / Administración.
EJEMPLO DE RESPUESTA: nombre, descripción, subtipos, área oficial y datos adicionales imprescindibles.

### Responsabilidades y acceso

INFORMACIÓN NECESARIA: receptores por categoría, responsable predeterminado, líderes, asignadores y roles habilitados para gestión/global.
POR QUÉ: el rol técnico actual no demuestra responsabilidad operativa.
AFECTA: Asignadas, Mi equipo, Todas, tomar y reasignar.
QUIÉN DEBERÍA CONFIRMARLO: Dirección / Operaciones / Tecnología.
EJEMPLO DE RESPUESTA: IDs de membresías de la organización y categorías que pueden atender/liderar, sin credenciales.

### Fechas y reglas

INFORMACIÓN NECESARIA: prioridad oficial, cancelación permitida, ventana de reapertura, tiempos de atención y definición de incumplimiento.
POR QUÉ: no inventar SLA ni compromisos.
AFECTA: prioridad, vencidas, cancelar y reabrir.
QUIÉN DEBERÍA CONFIRMARLO: Operaciones / Dirección.
EJEMPLO DE RESPUESTA: categoría, cancelación permitida sí/no, días autorizados para reabrir; vencimiento sobre fecha comprometida.

### Confidencialidad e integraciones

INFORMACIÓN NECESARIA: visibilidad por categoría, casos que requieren aprobación, almacenamiento oficial y fuentes de cliente/proyecto/evento.
POR QUÉ: evitar exposición de solicitudes sensibles y relaciones inexistentes.
AFECTA: acceso de equipo/global, aprobaciones, archivos y contexto.
QUIÉN DEBERÍA CONFIRMARLO: Dirección / Administración / Tecnología.
EJEMPLO DE RESPUESTA: participantes autorizados, política de almacenamiento privado y contrato de entidades/aprobaciones.

## Riesgos

Migración requiere despliegue y configuración por el responsable de Supabase. No modificar datos remotos sin conexión administrativa autorizada. Falta vínculo estable con personal; se usan usuarios reales sin duplicarlos. El catálogo vacío impide enviar: es una dependencia real, no un error que deba ocultarse con datos ficticios. Pendientes de backend externo se detallan en FRONTEND_REQUIREMENTS_MIS_SOLICITUDES.md.

## Resultados y validaciones

### 1. Resumen

Implementados módulo de solicitudes, migración PostgreSQL aditiva, operaciones transaccionales, autorización/RLS, catálogo configurable, conversación/historial y consumidor de Mi panel. No se ha desplegado la migración ni configurado categorías en Supabase remoto; no se anuncia como operación empresarial ya habilitada.

### 2. Auditoría inicial

Se reemplazó únicamente la ruta de solicitudes que antes delegaba en tickets de demostración. Se conservaron navegación, auth, Personal y demás cambios locales previos. Hallazgos completos y decisiones antes de programar: secciones superiores de este documento.

### 3. Archivos creados

| Ruta                                                                                          | Propósito                                                                                                        |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `supabase/migrations/202610020001_requests.sql`                                               | Tablas, índices, cuatro permisos, RLS, máquina de estados, RPC transaccional, proyecciones de nombres y Mi panel |
| `src/lib/requests/model.ts`                                                                   | DTO, esquemas Zod, labels, filtros y fechas; reutiliza estados/prioridades de Ticket                             |
| `src/server/requests/service.ts`                                                              | Contexto real y lecturas scoped/paginadas                                                                        |
| `src/server/requests/dashboard.ts`                                                            | Adaptador de una sola consulta para Mi panel                                                                     |
| `src/app/actions/requests.ts`                                                                 | Server Action autenticada, validación, errores e invalidación de rutas                                           |
| `src/components/requests/page.tsx`                                                            | Server Component y estado de carga                                                                               |
| `src/components/requests/screen.tsx`                                                          | Listado, filtros, asistente, detalle, comentarios, historial y diálogos de acciones                              |
| `src/components/requests/requests.css`                                                        | Estilos del módulo y tarjetas móviles                                                                            |
| `src/server/requests/database.test.ts`                                                        | Pruebas contra migraciones SQL ejecutadas en PostgreSQL local                                                    |
| `src/server/requests/service.test.ts`, `dashboard.test.ts`                                    | Alcance de consultas y adaptación a Mi panel                                                                     |
| `src/app/actions/requests.test.ts`                                                            | Frontera de autenticación/validación/errores                                                                     |
| `src/lib/requests/model.test.ts`, `src/components/requests/screen.test.tsx`                   | Contratos, fechas y presentación                                                                                 |
| `src/test/requests-fixture.ts`                                                                | Datos exclusivamente sintéticos para tests/preview                                                               |
| `tests/requests-preview/index.html`, `main.tsx`, `mocks.tsx`, `vite.config.mts`, `.gitignore` | Vista aislada de pruebas visuales, sin sesión ni persistencia productiva                                         |
| `docs/MIS_SOLICITUDES_IMPLEMENTATION.md`, `FRONTEND_REQUIREMENTS_MIS_SOLICITUDES.md`          | Auditoría/entrega y contrato/despliegue                                                                          |

### 4. Archivos modificados

- `src/app/workspace/[module]/page.tsx`: conecta RequestsPage en la misma ruta, pasa searchParams asíncronos; mantiene otros módulos.
- `src/contracts/identity.ts` y su test: extensión aditiva de cuatro permisos, sin nuevos roles.
- `src/lib/workspace/model.ts`: reutiliza Ticket agregando draft/under_review y actualiza descripción de solicitudes.
- `src/server/dashboard/data.ts`: conecta la fuente real de solicitudes.
- `src/lib/dashboard/aggregate.ts`: permite filtro de vencidas y acción Nueva solicitud para create_requests real.
- `src/lib/dashboard/model.ts`: vacío de atención explícitamente limitado a solicitudes.
- `package.json` y `package-lock.json`: una dependencia dev, PGlite, para probar SQL/RLS sin tocar Supabase remoto.

### 5. Modelo de datos

request_categories y request_recipients son catálogo/enrutamiento; referencian organizations/memberships existentes. internal_requests conserva autor, responsable, categoría/subtipo, fechas diferenciadas, versión y resultado. request_comments/request_history mantienen conversación/trazabilidad. request_commands guarda hash y resultado de idempotencia, sin copia de contenido. Auditoría crítica en audit_events con organización y referencia de solicitud, sin mensajes/secretos en metadata.

### 6. State machine

Fuente autoritativa: request_actions + execute_request_command en PostgreSQL. UI recibe acciones, no decide privilegios. Borrador → enviada (open); asignación es relación independiente; open → under_review → needs_info → under_review; under_review → in_progress si aprobación no requerida; under_review → pending si requerida, sin resolución falsa. La integración futura de Aprobaciones podrá resolver approved/rejected con contrato acordado. approved → in_progress → resolved. Cancelación según configuración. Reapertura de resolved solo dentro de ventana configurada, conserva resultado anterior. No transiciones libres desde terminales.

### 7. Permisos

view_dashboard, perfil/membresía activos y AAL2 para todo acceso. create_requests para crear/enviar/editar/eliminar borrador propio. manage_requests más relación autorizada para atender. assign_requests más liderazgo de categoría para asignar/reasignar. view_all_requests solo amplía a solicitudes compartidas de la organización, además de las propias ya visibles; nunca a borradores/privadas ajenas. Comentar/responder/cancelar dependen de participación/estado/regla, no de nombres. RLS y RPC validan aunque se invoquen por fuera de la UI.

### 8. Asignación

Categoría selecciona área y responsable predeterminado configurados. Sin responsable queda por asignar. Receptor elegible puede tomar cola compartida; líder con permisos puede asignar a miembros activos habilitados. No se asignan personas por nombre/correo ni se duplican empleados. Conflictos se resuelven con row lock, versión y clave idempotente.

### 9. Funcionalidades terminadas en código

Listado con filtros/orden/páginas y contadores reales; vistas por autorización; catálogo sin hardcodes; crear/editar/eliminar borradores; enviar; código único generado en DB; detalle por URL; tomar/asignar/reasignar; revisar/pedir información/responder; comentarios; prioridad/fecha comprometida; iniciar/completar/cancelar/reabrir según configuración; historial y auditoría; integración de solicitudes/resumen/atención y acceso de creación desde Mi panel. Diálogos sensibles, validación, conservación de formulario al fallar, feedback y aviso de salida sin guardar. Probados localmente; habilitación remota pendiente.

### 10. Integraciones reales

Reutiliza autenticación Supabase, perfiles, organizaciones, membresías, permisos efectivos y audit_events. Consulta nombres mínimos autorizados desde perfiles. No crea una nueva base de empleados. Mi panel usa la misma tabla de solicitudes y comparte una sola RPC por render. No se certificó operación con usuarios empresariales reales desde esta sesión.

### 11. Funciones todavía no conectadas

Despliegue remoto y catálogo institucional; FK estable cuenta–empleado/área del solicitante; cliente/proyecto/evento; almacenamiento privado de archivos; notificaciones y menciones; decisión formal de aprobaciones; campos específicos por categoría. No hay botones de upload ni aprobación que finjan funcionar. Se muestran faltantes en formulario/detalle y se documentan operaciones necesarias.

### 12. Información necesaria

Las secciones superiores especifican qué falta, motivo, espacio afectado, quién confirma y ejemplos. Particularmente: categorías/subtipos, áreas, receptores/líderes, reglas de aprobación, confidencialidad, cancelación, reapertura, fecha comprometida y archivos. approval_required NULL bloquea iniciar trabajo hasta confirmar la regla. No hay SLA inventado.

### 13. Tests

`npm.cmd test`: **98 pruebas en 23 archivos, todas pasan**. De ellas, 22 ejecutan la migración y el flujo contra PostgreSQL embebido, con roles authenticated y claims de prueba; no son mocks de autorización. Se simulan únicamente las funciones de identidad Supabase de base para cargar sus migraciones sin un proyecto remoto. La extensión pgcrypto se omite en el harness porque gen_random_uuid ya está disponible; no se altera la migración productiva.

| Caso obligatorio     | Cobertura                                                                                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Borrador           | SQL: sin código, asignación, envío ni notificación                                                                                                    |
| 2 Envío              | SQL: código único, categoría/autor correctos, historial, replay idempotente                                                                           |
| 3 Solicitud ajena    | SQL/RLS: sin lectura, historial ni comentario; update directo denegado                                                                                |
| 4 Asignadas          | SQL: lectura de responsabilidad propia                                                                                                                |
| 5 Por asignar        | SQL/UI: sin responsable predeterminado permanece sin asignar                                                                                          |
| 6 Tomar              | SQL: receptor elegible queda responsable                                                                                                              |
| 7 Toma simultánea    | Dos comandos disputan versión; solo uno prospera. PGlite serializa conexión: falta repetir con dos conexiones reales en staging                       |
| 8 Pedir información  | SQL: mensaje obligatorio, estado y comentario                                                                                                         |
| 9 Responder          | SQL: solicitante vuelve a revisión, conserva conversación                                                                                             |
| 10 Prioridad         | SQL: old/new auditados, critical rechazado                                                                                                            |
| 11 Completar         | SQL: resumen, actor y timestamp; reapertura conserva resolución                                                                                       |
| 12 Cancelar          | SQL: motivo, actor e historial conservado, terminal no reiniciable                                                                                    |
| 13 Eliminar borrador | SQL: permitido solo propio y autorizado                                                                                                               |
| 14 Eliminar enviada  | SQL: transición rechazada                                                                                                                             |
| 15 Filtro            | SQL/servicio: alcance previo a filtros; UI parámetros                                                                                                 |
| 16 Búsqueda          | SQL/servicio: título/código dentro de RLS                                                                                                             |
| 17 Móvil             | Navegador: formulario y ficha a 390 px sin overflow; tablet 768 px sin overflow                                                                       |
| 18 Líder             | SQL + presentación: acceso a categoría compartida y asignación específica; no privadas ajenas                                                         |
| 19 Global            | SQL + presentación: vista autorizada, no concede gestión ni abre privadas                                                                             |
| 20 Sesión inválida   | SQL AAL1/membresía suspendida y Server Action que conserva redirect; navegador en build real sin sesión muestra formulario de acceso, sin solicitudes |

### 14. Validaciones

TypeScript, lint y build pasan; pruebas 98/98. Prettier del alcance pasa. `npm.cmd run format:check` global detectó 99 archivos con formato previo; se corrigió package.json, que sí fue modificado, y se conservaron los demás para no reformatear módulos ajenos. La ruta real `/workspace/requests` sin sesión muestra el formulario de acceso, sin registros ni errores de navegador. Vista aislada: `node node_modules/vite/bin/vite.js --config tests/requests-preview/vite.config.mts`, puerto 3104, banner DEMO DATA. Formulario, selección de categoría y fallo controlado revisados: título/descripción conservados, sin éxito falso. Ficha, conversación, historial y cierre con Escape revisados. Capturas locales ignoradas por Git. El mock visual no guarda; persistencia/transacciones se verificaron separadamente con SQL. Servidores y navegadores temporales cerrados al terminar.

### 15. Riesgos y límites

No aplicar producción sin revisar configuración y probar con dos sesiones reales. Catálogo privado sin responsable predeterminado queda sin receptor; se documenta para configuración, no se amplía su acceso automáticamente. Reglas de roles actuales son compartidas por rol: excepciones individuales requieren acuerdo del sistema de identidad. Las fuentes externas pendientes están listadas, no resueltas con datos ficticios. Historial de borrador se elimina junto con él, pero queda auditoría mínima de eliminación. Paginación por offset es coherente con el patrón actual; evaluar cursor si crece el volumen.

El instalador detectó una vulnerabilidad preexistente en Next 16.3.5 (`npm audit`, GHSA-vcvr-r3jv-pc5j, next/og ImageResponse), no en PGlite. No se actualizó el framework dentro de esta tarea de solicitudes. No se usa next/og en los archivos añadidos. El build también advierte del package-lock de la carpeta padre, como antes; no impide compilar.

### 16. Siguiente paso

Aplicar migración revisada en staging, completar catálogo/permisos con información real y validar con solicitantes A/B, receptor, líder y global. Después habilitar Supabase del entorno local/productivo siguiendo `FRONTEND_REQUIREMENTS_MIS_SOLICITUDES.md`. Conectar almacenamiento y aprobaciones únicamente con sus contratos oficiales. No se hizo commit, push ni cambio remoto de datos en esta tarea.
