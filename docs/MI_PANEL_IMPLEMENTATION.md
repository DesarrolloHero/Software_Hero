# Mi panel — auditoría e implementación

Fecha: 2026-10-02. Alcance exclusivo: `/dashboard` y componentes/servicios necesarios para Mi panel. Se conservan todos los cambios locales anteriores. No se desarrollan los módulos enlazados ni se modifican datos empresariales.

## Auditoría previa a modificar código

| Área                                     | Estado encontrado                                                                                                                                                                                                                                                     |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ruta                                     | `src/app/dashboard/page.tsx` llama `WorkspacePage` y el componente genérico Workspace. `/workspace/dashboard` ya redirige a `/dashboard`.                                                                                                                             |
| Layout / sidebar / header                | `src/app/layout.tsx` carga estilos; `WorkspaceShell` contiene navegación por permisos, cabecera, campana y logout existente.                                                                                                                                          |
| Componentes                              | Reutilizables: WorkspaceShell, Icon, Badge, Dialog, Field, EmptyState. ConnectedHome es un inicio mínimo, no un panel personal completo.                                                                                                                              |
| Autenticación                            | `requireSessionContext`, `requireEffectivePermission`, Supabase SSR, perfil activo, membresía y AAL2. Login y logout son Server Actions existentes; MFA tiene endpoints propios.                                                                                      |
| Usuario                                  | `MeDto.user` contiene id, email, displayName, status. Los permisos efectivos vienen del backend para la primera membresía activa. No hay selector global acordado.                                                                                                    |
| Empleados                                | `personnel_employees` real, con organización, nombre/cargo/correo laboral y datos privados. RLS y grants restringen directorio con `view_personnel`. No duplicar tabla ni cargar datos privados.                                                                      |
| Vínculo cuenta–empleado                  | No hay `user_id`/FK en personal ni `employee_id` en perfil. Hay unicidad de organization_id/work_email. Solo se puede buscar coincidencia exacta autorizada por correo y organización; no usarla como asignación de permisos ni como relación contractual permanente. |
| Cargo / área / foto                      | Cargo existe en personal. Área, jerarquía y foto no están en el DTO de identidad ni en el directorio. Deben señalarse donde se muestran.                                                                                                                              |
| Roles                                    | owner/operator/viewer. No hay rol dirección/tecnología ni permiso global operativo explícito.                                                                                                                                                                         |
| Proyectos/eventos                        | No hay entidades, APIs o servicios operativos. `WorkspaceData.events` representa actividad demo, no eventos producidos.                                                                                                                                               |
| Solicitudes/aprobaciones/incidencias     | Tickets en sessionStorage solo en modo demo. No hay asignaciones/autoría por IDs reales ni fuente persistente multiusuario.                                                                                                                                           |
| Aplicaciones/alertas/costos/renovaciones | Modelos de presentación y fixtures demo; no telemetría ni fuente operativa.                                                                                                                                                                                           |
| Documentos                               | La ruta documents es Guías y ayuda estática, no un repositorio de documentos.                                                                                                                                                                                         |
| Notificaciones                           | Eventos locales con flag read, sin bandeja por destinatario. No usar como datos reales.                                                                                                                                                                               |
| Actividad                                | Existe audit_events, pero no política de lectura para authenticated en migraciones inspeccionadas. El RPC de escritura no establece organization_id. No consultar todo y filtrar en navegador, ni anunciar vacío real sin acceso.                                     |
| APIs                                     | /api/v1/me, permisos, login/logout/refresh/MFA; Personal consulta Supabase y usa Server Actions. No hay API de dashboard.                                                                                                                                             |
| Fuentes antiguas                         | lib/assets/data y lib/operations/data son fixtures históricos; no son fuentes operativas.                                                                                                                                                                             |
| Proxy                                    | El proxy de raíz comprueba cookie demo. La autorización efectiva del servidor sigue siendo obligatoria; verificar el flujo real de Next con src/app, no usar presencia de cookie como prueba de autenticación.                                                        |

## Arquitectura y plan

1. Extraer Mi panel de Workspace a su ruta Server Component propia, reutilizando WorkspaceShell. No tocar el funcionamiento de los demás módulos.
2. Autorizar primero mediante `requireEffectivePermission("view_dashboard")`; crear contexto exclusivamente del servidor, con usuario/organización/membresía/permisos reales. No aceptar IDs del navegador.
3. Agregador independiente con fuentes tipadas y `Promise.allSettled`. Diferenciar disponible-vacío, integración pendiente, sin autorización y error. No caché global ni sessionStorage para datos personales.
4. Consultar únicamente columnas laborales mínimas, con organización + correo exacto + activo + permiso de directorio. Un empate, falta de correspondencia o acceso no disponible no vincula personas. Área/foto quedan pendientes. No realizar consulta global de empleados.
5. Proyecciones de dashboard, no nuevos DTO de negocio: atención, resumen, proyectos, próximas fechas, solicitudes, decisiones, incidencias, alertas, notificaciones, actividad y bloques especiales. Reutilizar prioridad de Ticket; no nuevos roles o enums de negocio.
6. Implementar cada bloque y su estado. Orden móvil igual al encargo. Mostrar como máximo cinco elementos; enlace a lista solo si la fuente confirma un destino funcional. No enlazar módulos que solo muestran conexión pendiente.
7. Header con hora Bogotá, nombre real, cargo/área o INFORMACIÓN NECESARIA. Menú personal con perfil en diálogo y logout existente. Buscar abre interfaz explícita de integración pendiente. Crear muestra solo acciones con capacidad y destino; sin acciones disponibles el control explica la dependencia, sin simular altas.
8. Tests de aislamiento, permisos, orden, tiempo local, estados, acciones y fallo independiente; checks de código y revisión visual. Fuentes ausentes permanecen señaladas aunque exista UI completa.

## Decisiones y riesgos

- Una fuente no implementada no equivale a «No tienes pendientes». “Todo al día” requiere consulta autorizada y disponible. No producir ceros ficticios.
- No se asume que owner pueda aprobar solicitudes, consultar finanzas o ver proyectos globales. Resumen HERO requiere capacidad global explícita de una futura fuente autorizada. El bloque técnico puede indicar integración pendiente para `edit_assets` + `view_audit`, sin métricas inventadas.
- El correo laboral solo resuelve una coincidencia para presentación dentro de permisos existentes. Se documenta origen; para viewer o sin coincidencia mostrar falta de vínculo, no elevar privilegios. Requiere posteriormente relación estable aprobada por backend.
- No se leen `metadata`, salarios, documentos, teléfono personal, dirección, claves o tokens. No habilitar políticas nuevas para hacer funcionar un widget.
- La revisión de información empresarial pendiente vive dentro de cada bloque. Se conserva la identidad oscura y no se generan estadísticas o empresas falsas.
- Las pruebas de componentes con datos sintéticos no equivalen a integración real de módulos inexistentes. Documentar esa diferencia al entregar.

## PERMISOS NECESARIOS

Se usan los permisos existentes: view_dashboard para la página, view_personnel para la coincidencia laboral/directorio, view_audit y edit_assets para elegibilidad técnica. No se añaden valores al contrato compartido.

Pendientes de acuerdo: lectura personal/área/proyecto/global; aprobación asignada; creación de solicitud/incidencia/proyecto/cliente/evento/proveedor/documento; bandeja por destinatario; actividad segura; visión directiva y financiera. Necesitan autorización server-side específica, no equivalencias automáticas con manage_users u owner.

## INFORMACIÓN NECESARIA

### Vínculo laboral

INFORMACIÓN NECESARIA: asociación estable entre cuenta y registro laboral.
POR QUÉ: personalización sin confundir personas ni conceder privilegios por correo.
AFECTA: cabecera, Mi perfil y futuras relaciones.
QUIÉN DEBERÍA CONFIRMARLO: Administración y Santiago.
EJEMPLO DE RESPUESTA: «La cuenta con ID autorizado corresponde al empleado con ID autorizado en la organización indicada»; no suministrar contraseñas.

### Organización

INFORMACIÓN NECESARIA: áreas oficiales, cargo actualizado, jerarquía y líderes.
POR QUÉ: contextualizar trabajo y responsabilidades sin inferirlos del nombre.
AFECTA: cargo/área del header y experiencia por responsabilidades.
QUIÉN DEBERÍA CONFIRMARLO: Administración / Dirección.
EJEMPLO DE RESPUESTA: «Área oficial, responsable del área y campo canónico en la fuente laboral».

### Decisiones y creación

INFORMACIÓN NECESARIA: quién aprueba cada tipo de caso, alcance y delegaciones; quién puede crear cada entidad.
POR QUÉ: mostrar acciones y decisiones válidas, sin usar owner como bypass.
AFECTA: Crear, acciones rápidas, aprobaciones y Resumen HERO.
QUIÉN DEBERÍA CONFIRMARLO: Dirección / Operaciones / Santiago.
EJEMPLO DE RESPUESTA: «Tipo de solicitud, capacidad requerida, aprobador, alcance y límite aplicable».

### Relaciones y fechas

INFORMACIÓN NECESARIA: asignaciones de proyectos/eventos, responsabilidades, fechas relevantes, reglas de prioridad y vencimiento.
POR QUÉ: atención y agenda personales basadas en hechos.
AFECTA: atención, resumen, proyectos y Próximamente.
QUIÉN DEBERÍA CONFIRMARLO: Operaciones / responsables de proyecto.
EJEMPLO DE RESPUESTA: «ID del proyecto, persona asignada, función, hito y fecha con zona horaria».

### Visibilidad y confidencialidad

INFORMACIÓN NECESARIA: visibilidad por persona/área/proyecto/global, datos confidenciales y costos autorizados.
POR QUÉ: minimizar payload y limitar consulta desde origen.
AFECTA: actividad, alertas, bloques globales y técnicos.
QUIÉN DEBERÍA CONFIRMARLO: Dirección / Administración / Tecnología.
EJEMPLO DE RESPUESTA: «Qué capacidad puede leer cada campo dentro de qué organización y alcance».

### Comunicaciones y calendario

INFORMACIÓN NECESARIA: destinatarios de notificaciones y fuente oficial de agenda; confirmar si habrá Google Calendar.
POR QUÉ: evitar feed global y eventos duplicados.
AFECTA: campana, notificaciones y Próximamente.
QUIÉN DEBERÍA CONFIRMARLO: Operaciones / Tecnología.
EJEMPLO DE RESPUESTA: «La agenda procede del sistema acordado y muestra únicamente eventos asignados al usuario».

## Elementos de backend

Ver [FRONTEND_REQUIREMENTS_MI_PANEL.md](FRONTEND_REQUIREMENTS_MI_PANEL.md). No se crean endpoints o tablas para satisfacer fuentes ausentes. La implementación completa de UI y agregación no certifica integraciones operativas pendientes.

## Resultados

### 1. Resumen

Mi panel tiene ruta propia, cabecera personal, fuentes independientes, estados honestos, bloques de trabajo y variantes por capacidades. La interfaz y agregación están implementadas; las fuentes operativas ausentes siguen pendientes. No se considera terminada la integración empresarial hasta conectarlas y probar usuarios reales.

### 2. Archivos creados

| Ruta                                                                                                                      | Propósito                                                                   |
| ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `docs/MI_PANEL_IMPLEMENTATION.md`                                                                                         | Auditoría, decisiones, información necesaria y entrega                      |
| `docs/FRONTEND_REQUIREMENTS_MI_PANEL.md`                                                                                  | Fuentes y acuerdos de backend por bloque                                    |
| `src/app/dashboard/dashboard.css`                                                                                         | Estilos limitados al panel y responsive                                     |
| `src/app/dashboard/loading.tsx`, `error.tsx`                                                                              | Carga y recuperación de ruta                                                |
| `src/components/dashboard/header.tsx`                                                                                     | Identidad, fecha, perfil, búsqueda pendiente, Crear y campana               |
| `src/components/dashboard/screen.tsx`                                                                                     | Bloques y variantes del panel                                               |
| `src/components/dashboard/states.tsx`                                                                                     | Vacíos/información, reintentos, skeleton y aislamiento de errores de render |
| `src/lib/dashboard/model.ts`, `aggregate.ts`, `time.ts`                                                                   | Proyecciones, alcance/orden/acciones y calendario Bogotá                    |
| `src/server/dashboard/data.ts`                                                                                            | Contexto autenticado y consulta laboral mínima                              |
| `src/lib/dashboard/aggregate.test.ts`, `src/server/dashboard/data.test.ts`, `src/components/dashboard/dashboard.test.tsx` | Pruebas de lógica, servidor y UI                                            |
| `src/test/dashboard-fixture.ts`                                                                                           | Escenarios sintéticos exclusivos de pruebas                                 |
| `tests/dashboard-preview/index.html`, `main.tsx`, `mocks.tsx`, `vite.config.mts`, `.gitignore`                            | Vista aislada para revisión visual; nunca importada por rutas Next          |

### 3. Archivos modificados

- `src/app/dashboard/page.tsx`: reemplaza dashboard genérico por autorización y carga del panel con Suspense.
- `src/components/workspace/shell.tsx`: añade slot opcional `headerActions`; conserva comportamiento anterior para otras pantallas. Este archivo ya era un cambio local previo sin seguimiento.
- Los cambios previos de Personal, Workspace y documentos de fase 1 se conservaron; no forman parte de la implementación nueva de Mi panel.

### 4. Funcionalidades terminadas

Saludo/fecha en Bogotá, nombre de cuenta, iniciales, perfil consultable, cierre de sesión existente, consulta laboral autorizada, navegación existente, búsqueda con explicación de integración pendiente, Crear sin altas simuladas y campana hacia el bloque de notificaciones. Atención ordenada con máximo cinco; resumen hasta cuatro indicadores; proyectos/agenda/solicitudes; decisiones, incidencias, alertas, visión global y tecnología condicionales; notificaciones y actividad separadas. Estados vacíos, faltantes y errores por bloque, reintento y carga de ruta. La carga inicial espera a las fuentes; no hay streaming independiente por widget. El reintento refresca la ruta agregada sin API adicional.

### 5. Datos reales utilizados

Identidad, membresía, organización, rol y permisos del servidor. Consulta Supabase de empleado activo únicamente por organización/correo, con permiso de directorio. La consulta laboral está implementada y probada con cliente simulado; no se certificó una coincidencia de empleado real autenticado en esta sesión. No se usaron fixtures operativos ni sessionStorage en la ruta real.

### 6. Pendientes de backend

Asignaciones/proyectos, solicitudes/aprobaciones, agenda, incidencias/alertas, notificaciones/lectura, auditoría autorizada, métricas personales/globales, búsqueda y formularios de creación. No se crean endpoints ficticios. Los adaptadores solo aceptarán destinos funcionales y datos autorizados. La capacidad global y de aprobar permanece desactivada en producción hasta tener autorización explícita de fuente.

### 7. Información necesaria

Vínculo laboral estable, áreas/cargos/fotos, responsables, aprobadores/delegaciones, reglas de prioridad/vencimiento, confidencialidad/alcance global y calendario oficial. Los espacios de UI indican cada faltante y las secciones anteriores incluyen quién debe confirmarlo y ejemplo de respuesta.

### 8. Permisos

Autorización `view_dashboard` antes de cargar; no se aceptan IDs del navegador. Fuentes restringidas no se invocan. Se filtra por organización y relación con usuario; alcance global solo en overview con capacidad explícita. Proyección por whitelist elimina metadata inesperada e IDs de otros destinatarios. Sin nuevos roles, grants, políticas ni asignaciones por nombre. Sin caché compartida del panel; componente keyed por usuario/membresía.

### 9. Tests ejecutados

`npm.cmd test`: **56 pruebas en 17 archivos, todas pasan** (20 pruebas nuevas respecto de las 36 previas). Cubren permisos, orden, aislamiento entre usuarios/organizaciones, datos privados inesperados, acciones, badge, zona horaria, errores de fuente, contexto inválido y consulta laboral mínima.

| Caso requerido        | Evidencia y alcance                                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1. Usuario general    | Tests y preview: solo datos de alcance personal; fuentes restringidas no se consultan                                          |
| 2. Aprobaciones       | Tests y preview de capacidad explícita; asignación real pendiente                                                              |
| 3. Técnico            | Tests y preview; estado tecnológico condicional                                                                                |
| 4. Global             | Tests y preview; no permite cruzar organización                                                                                |
| 5. Sin proyectos      | Test y navegador: vacío explícito                                                                                              |
| 6. Sin pendientes     | Test y navegador: Todo al día solo con fuente ready vacía                                                                      |
| 7. Sin notificaciones | Tests: sin badge falso; preview vacío                                                                                          |
| 8. Sesión inválida    | Test y navegador en build real `/dashboard`: formulario de correo/contraseña; sin datos del panel                              |
| 9. Sin permiso        | Tests de autorización y loaders no invocados; falta prueba E2E con cuenta real restringida                                     |
| 10. Falla una fuente  | Tests y preview: error/reintento de proyectos, demás bloques permanecen                                                        |
| 11. Móvil             | Captura revisada a 390×844; ancho scroll 390. Tablet 768: scroll 768. Escenarios sin overflow                                  |
| 12. Dos usuarios      | Tests y cambio de escenario en navegador: desaparecen registros del usuario anterior; falta alternancia E2E de sesiones reales |

### 10. Validaciones

- `npm.cmd run typecheck`: pasa; build final también valida TypeScript.
- `npm.cmd run lint`: pasa, sin errores.
- `npm.cmd test`: 56/56.
- `npm.cmd run build`: pasa; 25 páginas generadas y `/dashboard` dinámica.
- Prettier aplicado solo a archivos del alcance; no se reformatea masivamente el repositorio.
- Vista aislada con Vite ya disponible a través de Vitest: `node node_modules/vite/bin/vite.js --config tests/dashboard-preview/vite.config.mts`. Banner explícito DEMO DATA. No incorpora dependencias nuevas ni bypass de autenticación en la app.
- Navegador: render escritorio/móvil, búsqueda modal, perfil, Escape nativo y menú móvil; escenarios general/vacío/aprobador/técnico/global/error/otro usuario. Sin errores reportados por navegador. La autenticación real se revisó por separado en build de producción sin sesión.

### 11. Riesgos y límites

El correo no es una FK estable cuenta–empleado. Usuarios sin permiso de directorio necesitan una futura consulta autorizada de su ficha. Faltan contratos de responsabilidad y fuentes operativas; no se certifican aprobaciones, login/MFA con credenciales reales ni datos de una cuenta empresarial desde estas pruebas. Los enlaces de futuros adaptadores requieren comprobar funcionalidad y permiso además de la whitelist de rutas. Los futuros feeds paginados deben suministrar un total unread autorizado independiente: hoy el contador representa la lista recibida. El build advierte de un package-lock en la carpeta padre fuera del repositorio anidado; no impide compilar. No se modifica el backend para ocultar esas limitaciones.

### 12. Siguiente paso para completar Mi panel

Acordar con Santiago el vínculo cuenta–empleado y contratos documentados. Conectar primero asignaciones, solicitudes y notificaciones mediante adaptadores server-side con permisos, límites y cancelación. Después probar con dos cuentas reales de distintos alcances y confirmar los datos visibles con responsables de la agencia.
