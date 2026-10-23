# HERO CONTROL — diagnóstico y propuesta funcional

Fecha: 2026-10-01. Responsable frontend: Nicolás Corredor. Backend: Santiago Pineda.
Owner institucional: Kevin Vargas. Estos nombres proceden del encargo, no de una consulta de usuarios.

## Alcance y conclusión

Se inspeccionó el frontend de la copia `SoftwHero/Software_Hero`, rama `integration/fase-1`, commit `e81e2665acb7c1786369d3cffea8708d3583cf4e`. La copia original en la carpeta superior es otro repositorio: conviene abrir esta copia como carpeta de trabajo para evitar ejecutar o editar el proyecto equivocado.

**La plataforma dispone de autenticación y personal conectados por código a Supabase, pero el espacio operativo continúa siendo una demostración local.** Conectar Supabase no activa automáticamente Clientes, Proyectos, Solicitudes ni el catálogo de bases. No se encontró implementación de Clientes, Proyectos, Eventos de negocio o índice documental.

La oportunidad principal consiste en conectar un recorrido diario: cliente → proyecto → equipo → solicitud → decisión → seguimiento. La identidad visual oscura, los grupos del menú y los componentes actuales sirven de base. No hace falta reemplazar todo el producto.

Esta entrega contiene diagnóstico, diseño funcional y requisitos propuestos. No modifica código de aplicación, contratos ejecutables, autenticación, roles, migraciones ni datos. No inicia una implementación. El encargo establece: «Después del diagnóstico y aprobación, implementar módulo por módulo».

**Límite de evidencia:** revisión estática del código, rutas, estilos, pruebas existentes y documentación. No se inició servidor ni se probó una cuenta, MFA o datos reales en esta revisión. «Conectado» significa que existe una ruta de código hacia Supabase; no certifica despliegue, migraciones aplicadas ni funcionamiento extremo a extremo. Los resultados históricos de otros documentos no son pruebas ejecutadas en esta entrega.

Documentos de esta propuesta:

- [Pantallas, campos, botones y acciones](FRONTEND_SCREEN_SPEC.md).
- [Convenciones propuestas de backend](FRONTEND_REQUIREMENTS_COMMON.md).
- [Clientes](FRONTEND_REQUIREMENTS_CLIENTS.md), [Proyectos](FRONTEND_REQUIREMENTS_PROJECTS.md), [Eventos](FRONTEND_REQUIREMENTS_EVENTS.md) y [Documentos](FRONTEND_REQUIREMENTS_DOCUMENTS.md).

## 1. Evidencia principal

| Evidencia                                                                                                      | Implicación                                                                                                                                      |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/components/workspace/workspace.tsx`, carga condicionada a `demo` y rama `!demo && module !== "documents"` | Los módulos del espacio no tienen fuente operativa; en Supabase muestran explícitamente que falta conexión.                                      |
| `src/lib/workspace/service.ts`                                                                                 | Solo existe adaptador síncrono de demo en `sessionStorage`, con alcance organización/usuario. No ofrece persistencia compartida.                 |
| `src/lib/workspace/model.ts`                                                                                   | Sus modelos se declaran propuestas de frontend, no DTO aprobados. `relatedId` permite una relación simple; `details` es un diccionario de texto. |
| `src/app/personnel/page.tsx` y `actions.ts`                                                                    | Lectura y CRUD de personal en Supabase, permiso por organización, AAL2 y revalidación.                                                           |
| `src/server/auth/current.ts`, `identity.ts` y `src/contracts/identity.ts`                                      | Perfil, membresías, MFA y permisos efectivos existentes; no sustituirlos por roles derivados en cliente.                                         |
| `src/app/api/v1/`                                                                                              | Hay APIs de identidad y MFA; no hay APIs operativas de clientes, proyectos, solicitudes o inventario.                                            |
| `src/app/workspace.css`                                                                                        | Tema oscuro azul/naranja, foco visible, adaptación móvil y reducción de movimiento existentes. Evaluación visual pendiente.                      |

## 2. Rutas, menú y pantallas actuales

### Acceso, compatibilidad y diagnóstico

| Ruta                                                                 | Comportamiento observado en código                                                              |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `/`                                                                  | Formulario de correo/contraseña sin sesión; con identidad dirige a MFA o dashboard según AAL.   |
| `/mfa`                                                               | Configurar TOTP o verificar factor existente; al completar dirige al dashboard.                 |
| `/forbidden`                                                         | Explica acceso denegado y enlaza al panel.                                                      |
| `/dashboard`                                                         | `WorkspacePage` con módulo dashboard.                                                           |
| `/personnel`                                                         | Directorio conectado separado del shell del workspace.                                          |
| `/assets`, `/alerts`, `/audit`, `/backups`, `/deployments`, `/users` | Entradas antiguas que renderizan el mismo módulo correspondiente, no redirecciones HTTP.        |
| `/admin`                                                             | Renderiza Usuarios y permisos.                                                                  |
| `/operations`                                                        | Renderiza Inventario, con comprobación adicional de `edit_assets`.                              |
| `/reports`                                                           | Renderiza Inventario, con comprobación adicional de `view_audit`; no es un sistema de reportes. |
| `/phase-one-check`                                                   | Pantalla técnica protegida para comprobar permisos; fuera del menú diario.                      |
| `/workspace/[module]`                                                | Valida el módulo contra `moduleKeys`; desconocidos terminan en 404.                             |

La ruta dinámica acepta también `dashboard` y `personnel`. `/workspace/dashboard` duplica el panel. `/workspace/personnel` **no** renderiza el directorio real: pasa por el workspace genérico sin una rama de contenido para personal. El menú sí dirige correctamente a `/personnel`. Canonicalizar este caso es una corrección propuesta.

### Menú y madurez por módulo

Estado: **conectado** = código de integración; **demo** = interacción local funcional; **consulta demo** = presentación derivada de fixtures; **parcial** = estructura sin funcionalidad empresarial completa; **estático** = contenido local.

| Grupo actual    | Módulo / ruta del menú                    | Permiso actual de entrada | Estado y funciones actuales                                                                                                                     |
| --------------- | ----------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Mi trabajo      | Mi panel `/dashboard`                     | `view_dashboard`          | Demo: tarjetas enlazadas, reportar, pedir acceso, problemas, solicitudes, búsqueda de recursos y renovaciones. Sin experiencias por puesto.     |
| Mi trabajo      | Mis solicitudes `/workspace/requests`     | `view_dashboard`          | Demo: solicitud de acceso, lista, filtro, detalle, comentarios y cancelación.                                                                   |
| Mi trabajo      | Notificaciones `/workspace/notifications` | `view_dashboard`          | Demo: eventos locales, abrir destino, marcar una/todas leídas.                                                                                  |
| Operación       | Aplicaciones `/workspace/applications`    | `view_assets`             | Demo: catálogo, búsqueda/filtros, ficha, alta, edición de metadatos, abrir URL, reportar, solicitar acceso.                                     |
| Operación       | Incidencias `/workspace/incidents`        | `view_dashboard`          | Demo: alta, seguimiento, autoasignación, comentario y transición de estado.                                                                     |
| Operación       | Aprobaciones `/workspace/approvals`       | `manage_users`            | Demo: decidir sobre solicitudes locales con motivo; no concede permisos reales.                                                                 |
| Operación       | Alertas `/workspace/alerts`               | `view_audit`              | Consulta demo: estados problemáticos de recursos y bases; no monitoreo.                                                                         |
| Infraestructura | Inventario `/workspace/assets`            | `view_assets`             | Demo: dominios, hosting, servidores y certificados; no inventario físico ni préstamos.                                                          |
| Infraestructura | Bases de datos `/workspace/databases`     | `view_assets`             | Demo: internas/externas, empresa Hero/Nimbo, motor, clasificación, acceso y ficha. No abre tablas de personal.                                  |
| Infraestructura | Respaldos `/workspace/backups`            | `manage_users`            | Consulta demo: catálogo genérico y ejemplo; no ejecución, restauración ni historial real.                                                       |
| Infraestructura | Despliegues `/workspace/deployments`      | `view_audit`              | Parcial: catálogo genérico sin fixtures iniciales ni pipeline conectado.                                                                        |
| Infraestructura | Integraciones `/workspace/integrations`   | `view_assets`             | Demo: metadatos, dirección/acceso; sin mapa completo ni ejecuciones.                                                                            |
| Administración  | Usuarios y permisos `/workspace/users`    | `manage_users`            | Parcial: catálogo vacío y permisos de sesión en la rama demo; no CRUD de cuentas. En modo real el bloqueo general oculta también ese contenido. |
| Administración  | Personal HERO y Nimbo `/personnel`        | `view_personnel`          | Conectado: elegir organización, tabla, crear/editar/eliminar con `manage_personnel`.                                                            |
| Administración  | Proveedores `/workspace/providers`        | `manage_users`            | Demo: ficha genérica, alta, edición, contacto; sin homologación.                                                                                |
| Administración  | Costos y renovaciones `/workspace/costs`  | `manage_users`            | Demo: importe textual, moneda, periodicidad y fecha; sin pagos ni contabilidad.                                                                 |
| Administración  | Actividad `/workspace/audit`              | `view_audit`              | Demo: historial de esta pestaña; no consulta `audit_events`.                                                                                    |
| Ayuda           | Guías y ayuda `/workspace/documents`      | `view_dashboard`          | Estático: cinco guías desplegables; disponible también con Supabase. No es un índice de archivos.                                               |

Los permisos anteriores son el estado del frontend, no autorización suficiente para los futuros módulos. El backend debe aprobar capacidades y alcance antes de habilitar operaciones reales.

### Superficie backend existente

APIs encontradas: `GET /api/v1/me`, `GET /api/v1/me/permissions`; `POST /api/v1/auth/login`, `/logout`, `/refresh`, `/mfa/enroll`, `/mfa/challenge`, `/mfa/verify`; `DELETE /api/v1/auth/mfa/factors/[factorId]`.

El formulario de acceso llama la Server Action `login`, no el endpoint REST de login. Personal utiliza Server Components y Server Actions, no una API REST de personal. Conviene mantener estas distinciones en las pruebas y no crear un endpoint duplicado solo para el frontend.

Las migraciones versionadas contienen identidad (`profiles`, `organizations`, `memberships`, `role_permissions`, `audit_events`) y personal (`personnel_employees`, exámenes médicos y entregas de uniformes). Las dos últimas tablas no tienen pantalla implementada. Su existencia en SQL no confirma que se hayan aplicado al proyecto remoto.

## 3. Datos demo y funciones visuales

El fixture activo contiene seis recursos: dos aplicaciones, un dominio, un hosting, un respaldo y una integración; dos bases: una interna Hero y una fuente externa. No contiene base Nimbo inicial ni clientes reales. Solicitudes, comentarios, actividad, usuarios, proveedores, costos y despliegues empiezan sin registros salvo lo creado en la pestaña.

`sessionStorage` valida el esquema, distingue usuario/organización y conserva cambios al recargar la misma pestaña. No es un backend ni garantiza continuidad entre dispositivos. `Reiniciar demo` pide confirmación. Los formularios anuncian que no envían al equipo. Conservar esa honestidad, pero adoptar la etiqueta requerida **DEMO DATA** cuando se incorporen nuevos fixtures tras aprobar contratos.

Los recorridos demo sí tienen lógica: guardan, filtran y actualizan estados. No son botones vacíos, pero tampoco son flujos de producción. En cambio, Usuarios y Despliegues carecen de la gestión específica esperada; Alertas, Respaldos e Integraciones carecen de su fuente real. No hay ejecución real de backups, despliegues, pagos o sincronizaciones.

`src/lib/assets/data.ts` y `src/lib/operations/data.ts` mantienen datos antiguos sin importadores encontrados en `src`; no confundirlos con la fuente activa de las pantallas. Revisar y retirar solo en una tarea posterior con prueba de usos.

## 4. Componentes reutilizables y arquitectura

| Actual                                | Reutilización propuesta                                                                                                         |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `WorkspacePage` en `server-page.tsx`  | Mantener la validación de sesión/AAL2/permisos; separar carga por módulo y contexto de organización explícito.                  |
| `Workspace`                           | Extraer gradualmente shell, menú, cabecera y composición de panel; hoy concentra más de mil líneas, estado y todos los módulos. |
| `Catalog`                             | Base de `DataTable`, filtros y búsqueda; separar columnas y paginación por módulo, no imponer Resource a clientes/proyectos.    |
| `ResourceDetail`, `TicketDetail`      | Reutilizar patrones de ficha, relaciones, comentarios y acciones; dividir por dominio cuando los contratos lo requieran.        |
| `EntryForm`, `Field`                  | Reutilizar campos accesibles y validación; evitar un formulario universal creciente.                                            |
| `Badge`                               | Base compartida para `StatusBadge` y `PriorityBadge`, con diccionarios de dominio y texto además de color.                      |
| `Dialog`                              | Base de `ConfirmationDialog` y detalles compactos; fichas grandes como páginas con URL y pestañas.                              |
| `EmptyState`, `Icon`, `date`          | Mantener; añadir estados de fuente no conectada, acceso denegado, error y carga con semántica distinta.                         |
| `PersonnelDirectory`, `PersonnelForm` | Conservar CRUD existente; integrar en shell, extraer `PersonCard` y separar alta administrativa del directorio laboral.         |
| `LoginForm`, `MfaForm`                | Mantener flujos de identidad; no reutilizar demo como autenticación empresarial.                                                |
| Errores/carga de rutas                | Consolidar `ErrorState`, `LoadingState` y `PermissionDenied` sin perder autorización de servidor.                               |

Crear solo al necesitarlos: `EntityHeader`, `UserAvatar`, `ClientCard`, `ProjectCard`, `SupplierCard`, `ActivityTimeline`, `CommentsPanel`, `DocumentsPanel`, `RelatedEntities`, `QuickActions`, `SearchInput`, `FilterBar`, `DetailDrawer`. No crear una biblioteca de componentes vacíos de antemano. No se necesita otra librería UI para esta fase.

## 5. Problemas UX y redundancias priorizados

| Prioridad | Hallazgo concreto                                                                                           | Propuesta                                                                                                                   |
| --------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Alta      | En Supabase, el panel y casi todo el menú llevan a módulos sin conexión.                                    | Conectar una primera cadena útil, mostrar disponibilidad por módulo y no anunciar funcionalidades activas sin persistencia. |
| Alta      | Personal abandona el shell y solo ofrece volver al panel.                                                   | Llevar directorio al mismo marco de navegación, con empresa visible.                                                        |
| Alta      | El contexto general usa la primera membresía activa; el shell dice siempre Agencia Hero.                    | Acordar selección explícita de organización con backend; cambiar contexto invalida datos y filtros anteriores.              |
| Alta      | Personal consulta todas las membresías en `Promise.all`; un fallo puede bloquear todo el directorio.        | Estado por organización, sin mostrar como vacío un error o permiso denegado; verificar cada acceso.                         |
| Alta      | `documents` significa guías, no documentos; `events` del modelo significa actividad, no eventos producidos. | Reservar `document-library` y un dominio separado para eventos de negocio; evitar colisión y migración silenciosa.          |
| Alta      | El alta de personal pide salario, documento, domicilio y otros datos privados.                              | Separar directorio corporativo de gestión administrativa; no ampliar visibilidad de esos campos.                            |
| Media     | Tabla titulada “Personal activo” consulta también inactivos; el estilo de estado es siempre `operativo`.    | Título “Directorio de personas”, filtro activo/inactivo y representación diferenciada.                                      |
| Media     | Personal no tiene búsqueda, paginación, ficha de persona ni contacto clicable.                              | Añadirlos con consulta autorizada y contrato ampliado; no descargar todo el personal para buscar.                           |
| Media     | Error de personal siempre dice timeout incluso ante otro fallo.                                             | Distinguir red, acceso, validación y servicio; mensajes accionables con identificador seguro.                               |
| Media     | El formulario genérico mezcla aplicaciones, proveedores y costos con campos técnicos.                       | Formularios específicos; referencias tipadas y `null` para dato ausente.                                                    |
| Media     | Una sola relación `relatedId`, responsables como texto y `details` genérico.                                | Relaciones identificadas y múltiples; separar persona laboral, cuenta y proveedor.                                          |
| Media     | Búsqueda global solo en dashboard, por recurso/responsable y datos de la demo.                              | Búsqueda superior autorizada por entidad y proyecto, paginada, sin filtrar información privada desde el cliente.            |
| Media     | Estados actuales de tickets no cubren borrador/revisión/completado del encargo.                             | Aprobar máquinas de estado de solicitudes e incidencias por separado; no renombrar datos existentes sin migración.          |
| Media     | Mapa de etiquetas de permisos en Usuarios omite los tres permisos de personal.                              | Completar traducciones con comprobación exhaustiva cuando se modifique esa pantalla.                                        |
| Media     | Notificaciones y Actividad comparten exactamente eventos locales.                                           | Separar bandeja por destinatario de auditoría inmutable del servidor.                                                       |
| Media     | `/reports` y `/operations` muestran inventario; `/admin` duplica usuarios.                                  | Mantener enlaces históricos con destinos claros y permisos equivalentes; no vender reportes inexistentes.                   |
| Media     | Dos archivos CSS y varias capas de sobrescrituras globales y del tema.                                      | Consolidar tokens gradualmente, sin reconstrucción visual ni cambio global de estilos.                                      |
| Baja      | Panel enfatiza ilustración y conteos de aplicaciones/bases.                                                 | Priorizar pendientes asignados y vencimientos; conservar solo cifras que abran una lista útil.                              |

Observaciones para pruebas de integración, no defectos reproducidos: el formulario de personal usa promesas con `void` dentro de transiciones; verificar bloqueo de doble envío y rechazo de red. Las acciones de personal invocan auditoría sin comprobar su error; acordar consistencia entre mutación y evento. El diálogo se cierra al pulsar fuera; definir aviso si hay cambios sin guardar.

La ausencia de permisos finos para solicitudes/aprobaciones/proveedores impide asumir que `manage_users` sea su autorización real. No ampliar permisos del viewer, ni convertir owner en un bypass, para que la maqueta resulte más cómoda.

## 6. Mapa funcional y navegación propuesta

```mermaid
flowchart TD
  Cliente[Cliente] --> Proyecto[Proyecto]
  Cliente --> Contactos[Contactos]
  Proyecto --> Equipo[Personas asignadas]
  Proyecto --> Proveedor[Proveedores y servicios]
  Proyecto --> Evento[Eventos de negocio]
  Proyecto --> Recursos[Aplicaciones e inventario]
  Evento --> Equipo
  Evento --> Proveedor
  Evento --> Recursos
  Proyecto --> Solicitud[Solicitudes]
  Solicitud --> Aprobacion[Aprobaciones]
  Proyecto --> Incidencia[Incidencias]
  Recursos --> Incidencia
  Proyecto --> Documento[Índice documental]
  Proyecto --> Costo[Costos autorizados]
  Recursos --> Infra[Bases, integraciones, respaldos y despliegues]
  Infra --> Alerta[Alertas reales]
  Solicitud --> Seguimiento[Actividad y notificaciones autorizadas]
  Aprobacion --> Seguimiento
  Incidencia --> Seguimiento
```

Las flechas son relaciones de producto propuestas, no tablas creadas. Cliente tiene varios proyectos/contactos; proyecto tiene varias asignaciones de personas/proveedores/activos/documentos y eventos. Las asignaciones necesitan identidad propia, fechas y responsabilidad. Una persona puede participar en varios proyectos. Un activo puede tener historial de préstamos, con validación de solapamientos. Las relaciones deben pertenecer al mismo contexto autorizado; relaciones entre organizaciones exigen acuerdo explícito.

Un usuario de acceso no equivale a un empleado; un empleado no implica cuenta. Nimbo no es por defecto una fuente externa ni un espejo editable. Una base técnica no es el registro empresarial de Clientes o Personal. Las fuentes externas referencian al catálogo canónico para evitar duplicar clientes y proveedores.

| Grupo final     | Entradas y rutas propuestas                                                                                                                                            |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mi trabajo      | Mi panel `/dashboard`; Mis solicitudes `/workspace/requests`; Notificaciones `/workspace/notifications`.                                                               |
| Operación       | Clientes `/workspace/clients`; Proyectos `/workspace/projects`; Eventos `/workspace/events`; Aplicaciones; Incidencias; Aprobaciones; Alertas, con sus rutas actuales. |
| Infraestructura | Inventario; Bases de datos; Respaldos; Despliegues; Integraciones, sin cambio de ruta.                                                                                 |
| Administración  | Usuarios y permisos; Personal HERO y Nimbo `/personnel`; Proveedores; Costos y renovaciones; Actividad, sin cambio de ruta.                                            |
| Conocimiento    | Documentos `/workspace/document-library`; Guías y ayuda **conserva** `/workspace/documents` inicialmente. Sustituye solo el rótulo Ayuda.                              |

La ruta nueva de Documentos evita romper marcadores existentes. Una futura ruta `/workspace/guides` podría aprobarse con redirección explícita; no se presupone en este MVP. Para fichas extensas proponer `/workspace/clients/[id]`, `/workspace/projects/[id]` y equivalentes; hoy no existen. Mantener enlaces `?id=` existentes durante la transición.

Conservar grupos y orden. Plegar grupos como mejora progresiva si el menú crece; no esconder acciones diarias. El directorio seguirá en Administración pero tendrá acceso rápido autorizado desde el panel y equipo de proyecto.

### Experiencias, sin roles nuevos

| Experiencia             | Prioridad de Mi panel                                                                     | Condición de visibilidad                           |
| ----------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Empleado                | Mis proyectos, solicitudes, incidencias asignadas, documentos recientes, directorio.      | Membresía/asignaciones y permisos de cada recurso. |
| Responsable de proyecto | Entregas, equipo, pendientes de decisión, proveedores y bloqueos del proyecto.            | Responsabilidad registrada, no solo rol operator.  |
| Operaciones             | Eventos próximos, disponibilidad de inventario, asignaciones y solicitudes por coordinar. | Alcance operativo aprobado.                        |
| Tecnología              | Aplicaciones afectadas, incidentes, alertas y vencimientos de infraestructura.            | Permisos técnicos efectivos.                       |
| Administración          | Personal, documentación de proveedores, contratos, renovaciones y decisiones.             | Permisos administrativos/financieros específicos.  |
| Directivo               | Decisiones, entregas en riesgo, incidentes críticos y costos autorizados.                 | Resumen calculado solo sobre datos autorizados.    |

La experiencia organiza información; nunca concede permisos. Una persona puede tener más de una experiencia. Fuente de preferencias y asignación por área pendiente de definición. No deducirla de los nombres Kevin/Nicolás ni del rol owner.

Panel propuesto: cabecera con organización y búsqueda; **Mi trabajo** con pendientes ordenados; **Necesita atención** solo con situaciones verificadas; **Actividad reciente** con actor/acción/recurso/fecha; **Acciones rápidas** autorizadas. Cada tarjeta abre un recurso o una lista con el filtro que produjo su cifra. Si una fuente falla, indicar indisponibilidad, no cero pendientes.

## 7. Contratos y permisos por acordar

Los únicos valores actuales son `view_dashboard`, `view_assets`, `edit_assets`, `delete_assets`, `manage_users`, `view_audit`, `view_personnel`, `manage_personnel`, `view_personnel_sensitive`. Roles: `owner`, `operator`, `viewer`.

El frontend consume permisos efectivos del backend. Las capacidades descritas en esta propuesta (por ejemplo, leer clientes asignados o archivar proyectos) son necesidades de producto, **no nombres añadidos a Permission**. Santiago y Nicolás deben acordar su representación y alcance; Kevin/Administración deben confirmar quién puede actuar. Hasta entonces no mapear capacidades nuevas a `manage_users` ni a `view_assets` por conveniencia.

| Familia                               | Backend requerido                                                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Panel                                 | Agregados de pendientes por usuario/contexto, fuente/fecha, enlace y estado de disponibilidad por sección.                      |
| Clientes/proyectos/eventos/documentos | DTO, relaciones y operaciones de las cuatro fichas de requisitos adjuntas.                                                      |
| Personal                              | Directorio laboral paginado, áreas, jefe, teléfono corporativo y referencias a proyectos; distinguir registro laboral y cuenta. |
| Solicitudes                           | Tipos institucionales, borradores, responsable/aprobador, fechas, adjuntos, comentarios y transiciones autorizadas.             |
| Aprobaciones                          | Decisor y alcance, separación solicitante/aprobador, motivo e impacto; control de concurrencia e idempotencia.                  |
| Incidencias                           | Asignación real, severidad, solución, estados y permisos de lectura propia/equipo.                                              |
| Proveedores                           | Catálogo oficial, categorías, contactos, documentos exigidos, proceso de aprobación/bloqueo.                                    |
| Inventario                            | Activos físicos/digitales, ubicación, condición, disponibilidad e historial de asignaciones/devoluciones.                       |
| Aplicaciones/bases/integraciones      | Propietario, relaciones, entornos, métricas con origen y fecha; sin credenciales en DTO.                                        |
| Alertas/respaldos/despliegues         | Fuente real de eventos/resultados, historial, severidad, responsable y fecha de última consulta.                                |
| Costos                                | Importe numérico con moneda, recurrencia, vencimiento y permisos financieros.                                                   |
| Actividad/notificaciones              | Eventos auditables separados de entregas por destinatario; lectura paginada y estado leído por usuario.                         |
| Búsqueda                              | Resultados agrupados autorizados en servidor, fragmento mínimo, destino válido y paginación.                                    |

## 8. INFORMACIÓN NECESARIA

Los responsables siguientes son sugeridos, no asignaciones confirmadas. No cargar registros ficticios como si provinieran de ellos.

| Dato requerido                                                                                      | Por qué se necesita                                            | Pantallas                                | Quién debería suministrarlo                 |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------- |
| Lista oficial de áreas, cargos y jerarquía                                                          | Organizar personas, asignaciones y experiencias.               | Personal, panel, proyectos, solicitudes. | Administración / Kevin.                     |
| Relación Hero–Nimbo, campos de origen y autoridad de edición                                        | Evitar duplicaciones y modificaciones en la fuente equivocada. | Personal, empresas, bases.               | Administración y Santiago.                  |
| Lista inicial de clientes, razón social, NIT, contactos, responsable y estado                       | Crear catálogo canónico verificable.                           | Clientes, proyectos.                     | Cuentas / Administración.                   |
| Proyectos vigentes e históricos a importar; códigos, tipos, estados, mínimos, responsables y fechas | Definir formularios y migración inicial.                       | Proyectos, panel.                        | Responsables de proyecto / Operaciones.     |
| Decisión sobre presupuestos, monedas y visibilidad                                                  | Evitar exposición o cálculos financieros incorrectos.          | Proyectos, costos, vista directiva.      | Kevin / Administración.                     |
| Tipos reales de solicitudes, aprobadores, delegaciones y decisiones exclusivas de Kevin             | Definir flujo y separación de funciones.                       | Solicitudes, aprobaciones.               | Kevin y responsables de área.               |
| Tipos de eventos, lugares, responsables y datos antes/durante/después                               | Diseñar operación y asignaciones.                              | Eventos, proyectos.                      | Producción / Operaciones.                   |
| Proveedores oficiales, categorías, documentos exigidos y quién aprueba/bloquea                      | Construir homologación útil.                                   | Proveedores, aprobaciones.               | Compras / Administración.                   |
| Inventario actual, códigos, ubicaciones, categorías y reglas de préstamo                            | Controlar disponibilidad y devolución.                         | Inventario, eventos, proyectos.          | Operaciones / Tecnología.                   |
| Aplicaciones, URLs autorizadas, responsables e infraestructura asociada                             | Evitar inventar salud o propiedad.                             | Aplicaciones, bases, integraciones.      | Nicolás y responsables de sistemas.         |
| Origen de alertas, backups y despliegues; retención y restauraciones verificadas                    | Mostrar resultados comprobables.                               | Panel técnico y continuidad.             | Tecnología / Santiago.                      |
| Servicios, frecuencias, renovaciones y responsables de pago                                         | Seguimiento operativo de costos.                               | Costos, alertas, panel.                  | Administración.                             |
| Repositorio documental actual, estructura, tipos y visibilidad                                      | Indexar enlaces sin reemplazar almacenamiento por defecto.     | Documentos, proyectos, guías.            | Administración y responsables documentales. |
| Procedimientos vigentes y contacto de soporte                                                       | Publicar ayuda correcta y mantenible.                          | Guías y ayuda.                           | Responsables de área / Nicolás.             |
| Asignaciones y preferencias para cada experiencia, alcance por organización                         | Personalizar sin inventar roles o permisos.                    | Panel, búsqueda y navegación.            | Kevin, Nicolás y Santiago.                  |

## 9. Orden de implementación y archivos previstos

No implementar todo simultáneamente. Cada etapa requiere contrato y datos mínimos, luego interfaz, integración y aceptación conjunta.

| Etapa        | Entrega verificable                                                                   | Archivos existentes a tocar y nuevos previstos                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Preparación  | Contratos aprobados, contexto de organización y shell reutilizable conservando rutas. | `src/components/workspace/server-page.tsx`, `workspace.tsx`, `src/lib/workspace/model.ts`; shell/contexto y servicios por dominio nuevos. Cambios de identidad solo coordinados. |
| Prioridad 1a | Clientes con listado, ficha y gestión autorizada.                                     | `src/app/workspace/[module]/page.tsx`, registro de módulos; `src/components/clients/`, `src/lib/clients/`, contrato aprobado en `src/contracts/`.                                |
| Prioridad 1b | Proyectos ligados a cliente y equipo; ficha navegable.                                | `src/components/projects/`, `src/lib/projects/`, rutas de ficha y contrato.                                                                                                      |
| Prioridad 1c | Directorio dentro del shell, búsqueda y vínculos de equipo.                           | `src/app/personnel/page.tsx`, `personnel-directory.tsx`, `error.tsx`; ampliar `src/contracts/personnel.ts` y acciones solo con acuerdo.                                          |
| Prioridad 1d | Solicitud real con seguimiento; Mi panel alimentado por esos datos.                   | `workspace.tsx`, `forms.tsx`, `details.tsx`, `src/lib/workspace/service.ts`; extraer dashboard y requests con adaptadores asíncronos.                                            |
| Prioridad 2  | Proveedores → Eventos → Incidencias/Aprobaciones → índice documental.                 | Componentes/servicios/contratos por dominio; reutilizar catálogo, relaciones y diálogos. Decisiones complejas esperan esta etapa.                                                |
| Prioridad 3  | Aplicaciones, inventario físico/digital, alertas verificadas y catálogo de bases.     | `catalog.tsx`, `details.tsx`, modelos separados y sus fuentes autorizadas.                                                                                                       |
| Prioridad 4  | Respaldos, despliegues, integraciones, costos y consulta de actividad completa.       | Adaptadores de consulta y pantallas específicas; sin ejecutar infraestructura por defecto.                                                                                       |

Aunque la pantalla de Actividad completa sea prioridad 4, **la auditoría de mutaciones reales empieza en prioridad 1**. Aunque Documentos sea prioridad 2, dejar desde prioridad 1 las relaciones acordadas sin botones de subida ficticios. Mi panel se construye en prioridad 1 conforme existan datos, no como dashboard vacío lleno de métricas.

Conservar `src/app/globals.css`, `workspace.css` y `layout.tsx` como base visual; cambios pequeños para componentes nuevos y descripción de producto. No sustituir tipografía/colores ni instalar componentes por anticipación. Migraciones y endpoints corresponden a la coordinación con Santiago, no a esta entrega frontend.

## 10. Criterios de aceptación y plan de pruebas

| Área                     | Criterio de aceptación                                                                         | Prueba prevista                                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Identidad                | Login sin sesión, MFA cuando corresponde, AAL2 y membresía vigentes; logout vuelve al acceso.  | Integración con cuenta autorizada; prueba negativa de acceso directo y sesión expirada.                         |
| Contexto                 | Empresa visible y datos aislados; cambio de contexto sin residuos de otra organización.        | Dos organizaciones, roles diferentes y enlace profundo cruzado rechazado por servidor.                          |
| Panel                    | Cada cifra/pendiente abre la lista exacta; no confundir indisponible con cero.                 | Contratos con casos vacío/error/parcial y acciones según capacidades.                                           |
| Clientes                 | Alta/edición/archivo autorizados, contactos y proyectos relacionados sin duplicados indebidos. | Validación de DTO, conflicto de identificador, permisos y persistencia tras recargar.                           |
| Proyectos                | Cliente y equipo válidos; fechas consistentes; cierre permitido solo según reglas.             | Relaciones inválidas, doble asignación, cambios concurrentes y transición rechazada.                            |
| Personal                 | Directorio no expone campos privados; acciones respetan organización y permisos.               | Inspección del payload, RLS entre organizaciones, filtro/búsqueda y error por organización.                     |
| Solicitudes/aprobaciones | Solicitante sigue su caso; decidir requiere autoridad; auditoría y efectos no se duplican.     | Dos usuarios reales de prueba, mismo ID después de recargar, denegación de autoaprobación según regla acordada. |
| Eventos/inventario       | Horarios/zonas correctos; conflictos de asignación visibles.                                   | Fechas límite, reserva solapada, devolución y mantenimiento.                                                    |
| Documentos               | Abrir referencia autorizada; editar metadata no concede acceso en el proveedor.                | URL inválida, archivo externo inaccesible, visibilidad y relación entre organizaciones.                         |
| Seguridad UX             | Acciones ocultas sin autorización y backend deniega petición directa.                          | Lectura/edición/archivo separados por capacidad; nunca bypass owner.                                            |
| Estados UI               | Carga, vacío real, sin coincidencias, sin fuente, denegado, error y éxito distinguibles.       | Matriz por pantalla con reintento sin perder datos introducidos.                                                |
| Accesibilidad            | Teclado, foco/retorno, etiquetas, errores anunciados y estado no solo por color.               | Recorrido de formularios y diálogos; pestañas por teclado; lector de pantalla.                                  |
| Responsive               | Menú y operaciones principales usables a 390, 768 y 1440 px; tablas con scroll localizado.     | Navegador real, zoom y ausencia de overflow de página.                                                          |
| Datos                    | Ninguna empresa/persona/métrica ficticia se presenta como real.                                | Fixtures tipados solo sobre contrato aprobado, marcados DEMO DATA y excluidos del recorrido real.               |

Comprobaciones por implementación aprobada: `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run format:check`, `npm.cmd run build`; después recorrido en navegador contra datos de prueba autorizados. No usar un test de mocks como evidencia de Supabase real. No ejecutar operaciones administrativas sobre datos empresariales para probar botones.

Pruebas existentes inspeccionadas: contratos de identidad/personal; permisos/AAL2; origen HTTP; endpoints de identidad y MFA; QR; esquema/demo/almacenamiento/transiciones/enlaces del workspace. Falta cobertura de navegador y de contratos operativos que todavía no existen. En esta entrega documental no se ejecutaron esas suites ni un build, ni se afirma que pasen.

## 11. Decisión solicitada

Aprobar o ajustar la navegación conservadora, la separación entre directorio y catálogo técnico, y el alcance de prioridad 1. Después acordar con Santiago los contratos de Clientes y Proyectos y suministrar los datos de negocio mínimos. La aprobación de esta propuesta no aprueba automáticamente permisos nuevos, despliegues ni cambios de datos.
