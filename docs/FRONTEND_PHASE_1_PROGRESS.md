# Primera entrega tras aprobar la propuesta funcional

Fecha: 2026-10-01. Rama: `integration/fase-1`. Base: `e81e2665acb7c1786369d3cffea8708d3583cf4e`.

Nicolás aprobó la propuesta de producto en la conversación. Esto habilita la preparación y el desarrollo incremental; no registra aprobación de Santiago a DTO, endpoints o permisos nuevos. Los documentos `FRONTEND_REQUIREMENTS_*` siguen siendo borradores de contrato.

## Implementado en esta entrega

- `WorkspaceShell` comparte navegación, cabecera, sesión, menú móvil y pie entre workspace y Personal. Conserva el filtrado por permisos efectivos.
- El workspace muestra el nombre de la organización de su contexto recibido del servidor. No se implementó un selector global de organización ni se cambió la regla actual de primera membresía activa.
- Personal se integra en ese shell, mantiene su selector propio de organización y conserva lectura/CRUD de Supabase. El título general del shell indica directorio por organización; la tabla identifica la empresa seleccionada.
- Búsqueda sobre los registros ya disponibles de la empresa seleccionada por número, nombre, cargo o correo, tolerando mayúsculas y acentos; filtro activo/inactivo, limpieza de filtros, conteo de resultados y estado sin coincidencias. No se añadió paginación ni búsqueda remota: siguen pendientes de contrato si crece el directorio.
- Los filtros y el formulario se limpian al cambiar de empresa; correo laboral enlazado para contactar; estados activos/inactivos diferenciados visualmente.
- `/workspace/personnel` redirige al directorio real y `/workspace/dashboard` a la ruta canónica del panel. Las rutas finales mantienen sus guardas de sesión/permisos.
- En sesión real, Mi panel ofrece accesos a Personal (solo con permiso) y Guías. Explica que todavía no puede consultar proyectos/solicitudes/aprobaciones; no muestra conteos falsos. Las notificaciones sin fuente no anuncian cero sin leer.
- El error general de Personal ya no atribuye todos los fallos a un timeout.

No se crearon endpoints, DTO ejecutables, fixtures empresariales ni permisos de Clientes. No se cambiaron roles, MFA, RLS, acciones de personal, datos remotos o configuración de autenticación. No se activó demo.

## Verificación

- TypeScript: aprobado.
- ESLint global y revisión de los archivos modificados: aprobados.
- Build de producción: aprobado; 25 páginas generadas. Advertencia de Next.js sobre el lockfile de la copia superior, sin error de compilación.
- Vitest: 36 pruebas, 14 archivos, aprobados. Incluye dos regresiones de navegación/renderizado: sin permiso no se enlaza Personal/Usuarios; acceso rápido a Personal depende del permiso; no presentar conteo de notificaciones desconocido como cero.
- Formato de todos los archivos de código cambiados: aprobado. `git diff --check`: aprobado.
- Formato global: no pasa por 103 archivos previos fuera de esta modificación; no se reformatearon indiscriminadamente.
- Navegador aislado con `agent-browser` sobre el servidor existente de esta copia en `localhost:3001`: login visible con correo/contraseña vacíos, sin entrada automática al panel; abrir `/workspace/personnel` sin sesión termina en `/`. Sin errores reportados por el comando `errors`.
- No se probó el directorio con una cuenta real, MFA ni mutaciones de datos. Las pruebas de renderizado no equivalen a integración real ni validación visual del directorio autenticado. Pendiente recorrido autorizado de escritorio/móvil y filtros con datos reales.

## Dependencias para continuar con Clientes

INFORMACIÓN NECESARIA:

| Dato                                                            | Por qué se necesita                                          | Pantalla                                  | Responsable sugerido                           |
| --------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------- | ---------------------------------------------- |
| Contrato y rama/API de Clientes, si ya existe                   | Conectar datos y gestión sin inventar endpoints.             | Listado, ficha y formularios de Clientes. | Santiago.                                      |
| Capacidades y alcance aprobados para leer/crear/editar/archivar | No reutilizar permisos técnicos o de usuarios indebidamente. | Clientes y navegación.                    | Santiago, Nicolás y responsable institucional. |
| Catálogo inicial y responsables de cuenta                       | No presentar empresas inventadas como reales.                | Clientes/Proyectos.                       | Cuentas / Administración.                      |

La prioridad 1 completa permanece pendiente. Esta entrega cubre preparación compartida, mejoras del directorio y un panel real mínimo. Continuar con Clientes cuando exista contrato coordinado; después Proyectos y Solicitudes. No se hizo push.
