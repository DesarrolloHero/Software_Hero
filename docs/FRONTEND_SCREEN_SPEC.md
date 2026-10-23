# HERO CONTROL — especificación funcional propuesta de pantallas

Complementa el [diagnóstico](FRONTEND_DIAGNOSIS_AND_PLAN.md). Todo lo descrito como objetivo es **propuesta pendiente de aprobación**, no funcionalidad entregada ni contrato de backend vigente. Conservar tema oscuro, marca, navegación y componentes existentes.

## Comportamiento compartido

Listado: encabezado con propósito, búsqueda, filtros de dominio, resultados y paginación de servidor. Ficha: identidad, responsable, estado, relaciones y acciones autorizadas. Formularios: mínimos requeridos claramente marcados; conservar valores al fallar; bloquear doble envío; éxito solo tras confirmación del servidor.

| Control compartido   | Resultado concreto                                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Menú / cerrar menú   | Abre/cierra navegación móvil, gestiona foco, Escape y fondo inactivo.                                                      |
| Organización         | Elige solo membresía autorizada, recarga permisos y datos; no altera permisos. Propuesta nueva.                            |
| Buscar               | Consulta entidades permitidas, agrupa resultados y lleva a ficha; no revela conteos de entidades inaccesibles.             |
| Filtros / limpiar    | Actualiza lista y URL; limpiar conserva contexto de organización.                                                          |
| Anterior / siguiente | Navega páginas del mismo filtro sin duplicar resultados.                                                                   |
| Ver / fila / tarjeta | Abre ficha con ID estable; respeta autorización incluso al copiar URL.                                                     |
| Crear / nuevo        | Abre formulario correspondiente; no guarda hasta confirmar.                                                                |
| Editar               | Abre únicamente campos que el usuario puede modificar; aplica control de versión.                                          |
| Guardar              | Valida, envía, espera respuesta, actualiza ficha y comunica resultado; error mantiene entrada.                             |
| Cancelar / cerrar    | Cierra sin guardar; si hay cambios pendientes pide confirmación.                                                           |
| Archivar             | Explica impacto y confirma transición autorizada; conserva historial y referencias.                                        |
| Reintentar           | Repite solo la lectura fallida o una mutación idempotente acordada.                                                        |
| Exportar             | Solo si backend autoriza conjunto y campos; no exportar automáticamente todos los datos privados. Hoy únicamente CSV demo. |
| Notificación         | Abre recurso permitido; marcar leída actualiza estado solo para el destinatario.                                           |
| Cerrar sesión        | Ejecuta logout y vuelve a acceso; no muestra secretos ni conserva contenido protegido.                                     |

Vacíos: “No existen proyectos registrados” con Crear solo si autorizado; sin permiso de creación, “No existen proyectos disponibles para tu cuenta”. Una fuente no conectada debe decirlo; no representarla como colección empresarial vacía. Sin resultados ofrece limpiar filtros. Registro inaccesible evita revelar si pertenece a otra organización.

Las capacidades de cada sección son semánticas propuestas; sus nombres técnicos y asignación a roles se acordarán con Santiago. No cambiar roles `owner`, `operator`, `viewer` ni inferir permisos por cargo.

## 1. Acceso y MFA

Campos actuales: correo, contraseña; factor TOTP y código de seis dígitos. Iniciar sesión valida identidad y dirige a MFA o panel. Configurar MFA inicia enrolamiento; Verificar y continuar verifica desafío; error permite corregir código. Añadir orientación de soporte y salida segura de MFA cuando se apruebe; no desactivar segundo factor. Mensaje de credenciales no revela existencia de cuenta; fallos de configuración/red se distinguen en diagnóstico seguro.

## 2. Mi panel

Campos: organización, usuario; pendientes con título, tipo, recurso, responsabilidad, prioridad, vencimiento, estado y enlace; actividad con actor, acción, objeto y fecha; disponibilidad y actualización de cada bloque. No requiere gráficos decorativos.

Botones: Reportar problema → formulario contextual; Nueva solicitud → elegir tipo y completar caso; Registrar cliente/Crear proyecto/Registrar proveedor/Registrar aplicación → formularios si autorizados; Ver aprobaciones → bandeja asignada; Ver todos → lista con filtros idénticos al resumen; Abrir pendiente → detalle del caso. Personalizar orden por experiencia y asignaciones, nunca por rol usado como sustituto del puesto.

Permisos: lectura de panel más lectura de cada entidad; crear y decidir se evalúan aparte. Filtros: mis pendientes, ámbito autorizado, plazo, prioridad. Sin fuente no mostrar cifras. Acceso rápido al directorio evita obligar a un empleado a buscar en Administración.

## 3. Clientes

Campos: ID, nombre comercial, razón social, NIT, estado, industria, ciudad, país, web, responsable de cuenta, inicio de relación, última actividad y observaciones. Contactos: nombre, cargo, área, correo, teléfono, canal preferido, proyecto y observaciones permitidas. Referencias: proyectos, eventos, aplicaciones, proveedores y documentos.

Ficha: Resumen / Contactos / Proyectos / Eventos / Aplicaciones / Documentos / Proveedores / Actividad. Lista con nombre, responsable, estado y actividad; filtros estado, responsable, ciudad/industria según datos aprobados.

Botones: Nuevo cliente → alta; Editar → metadata; Agregar contacto → contacto ligado al cliente; Crear proyecto → formulario con cliente precargado; Agregar documento → índice con relación precargada; Ver actividad → historial filtrado; Archivar → transición confirmada con impactos. Pestañas abren entidades relacionadas, no duplican sus registros.

Capacidades: leer cliente dentro de alcance, crear, editar, gestionar contactos, archivar; documentos y proyectos conservan permisos propios. Contrato: [Clientes](FRONTEND_REQUIREMENTS_CLIENTS.md).

## 4. Proyectos

Campos: ID/código, nombre, cliente, estado, tipo, responsable, equipo, inicio, fin estimado, prioridad, descripción, objetivo y presupuesto autorizado opcional con moneda. Relaciones: proveedores, eventos, aplicaciones, inventario, documentos, solicitudes, incidencias, aprobaciones, actividad. Hitos y entregables requieren contrato y datos propios, no porcentajes de avance inventados.

Ficha: encabezado con nombre/cliente/responsable/estado/fechas; Resumen (objetivo, equipo, próximos hitos, problemas), Personas (responsabilidad/fecha), Proveedores (servicio/responsable/estado), Recursos, Documentos, Operación y Actividad. Filtros cliente, responsable, equipo, estado, tipo y fechas.

Botones: Crear/Editar → formulario; Agregar persona → asignación laboral, no alta de usuario; Agregar proveedor → vínculo con servicio; Agregar recurso → asignación autorizada; Subir documento → solo con carga aprobada, inicialmente Registrar enlace; Crear incidencia/Nueva solicitud → contexto precargado; Cerrar proyecto → validación de pendientes y transición; Ver hito/entregable → detalle autorizado. No cerrar ocultando incidencias abiertas.

Capacidades: leer propios/equipo/organización según alcance, gestionar proyecto, asignar equipo/recursos/proveedores, cerrar/archivar y leer presupuesto por separado. Contrato: [Proyectos](FRONTEND_REQUIREMENTS_PROJECTS.md).

## 5. Personal HERO y Nimbo

Campos visibles actuales: número, nombre, cargo, contrato, correo y estado; DTO también incluye organización, talla e ingreso. Propuesta de directorio: foto, nombre, cargo, área, correo, teléfono corporativo, jefe, ingreso, estado, proyectos, eventos y aplicaciones relacionadas. Campos nuevos dependen de contrato/origen. No usar teléfono personal como corporativo ni publicar domicilio, salario o documento.

Botones actuales: empresa → cambia tabla; Añadir personal → alta administrativa; Editar → campos limitados de directorio/contrato; Eliminar → borrado definitivo con confirmación nativa. Propuesta: Contactar → correo/canal corporativo; Ver proyectos/Ver equipo/Actividad autorizada → listas relacionadas. Revisar con Administración si baja/inactivar debe ser la operación diaria en lugar de borrar; no cambiarlo unilateralmente.

Filtros propuestos: empresa autorizada, estado, nombre, cargo, área. Permisos actuales: `view_personnel`, `manage_personnel`; acceso sensible separado. El alta administrativa existente solicita datos privados: mantenerla separada de la consulta corporativa. La gestión de cuentas sigue en Usuarios, no en Personal.

## 6. Mis solicitudes

Campos objetivo: ID, título, tipo, solicitante, área, cliente/proyecto, descripción, prioridad, responsable, estado, creación, fecha requerida, adjuntos, comentarios e historial. Tipos candidatos del encargo: acceso, compra, tecnología, proveedor, diseño, desarrollo, soporte, inventario, documento, cambio de información, otro; confirmar catálogo real.

Estados objetivo: `draft`, `pending`, `under_review`, `approved`, `rejected`, `in_progress`, `completed`, `cancelled`. Actualmente solo hay solicitud de acceso demo y estados parciales. Separar aprobación de ejecución: aprobado no significa acceso concedido ni compra realizada.

Botones: Nueva → borrador; Guardar borrador → persistencia privada; Enviar → valida mínimos y enruta; Ver → detalle; Editar → solo borrador según encargo; Cancelar → transición permitida con motivo; Agregar comentario → publica a participantes autorizados; Adjuntar → carga autorizada con límites por definir, sin simular archivo guardado. Seguimiento muestra quién debe actuar.

Capacidades: crear y leer propias, lectura de equipo autorizada, editar borrador propio, cancelar según estado, comentar/adjuntar. Filtros tipo, estado, fecha, proyecto, responsable. Confirmar quién puede revisar cambios solicitados después de enviar.

## 7. Proveedores

Campos: nombre, razón social, NIT, categoría, servicios, ciudades, contacto(s), correo, teléfono, estado, responsable Hero, proyectos/eventos, documentos, cotizaciones, último servicio y observaciones. Estados propuestos: pending/approved/active/blocked/inactive. Categorías provienen de Hero, no fijarlas con ejemplos.

Botones: Nuevo/Editar → ficha; Agregar contacto → contacto vinculado; Agregar documento → requisito documental; Asignar proyecto → servicio/asignación; Ver historial → servicios/cambios. Aprobar/bloquear solo si se acuerda responsable y flujo, con motivo. Filtros categoría, ciudad, estado, servicio y responsable. Capacidades: consultar, gestionar, homologar/bloquear; ninguna se deduce de `manage_users`.

## 8. Eventos

Campos: ID, nombre, cliente, proyecto, fecha/hora y zona, lugar, ciudad, responsable, estado, aforo esperado, equipo, proveedores, inventario, aplicaciones, sistemas de registro, ticketing, pagos como referencias, documentos e incidencias. Estados planning/confirmed/in_progress/completed/cancelled. No implementar venta de entradas o cobro por incluir esas referencias.

Botones: Nuevo evento → alta; Editar → datos autorizados; Asignar equipo/proveedor/inventario → asignaciones con fechas; Agregar aplicación → relación; Subir documento → pendiente de almacenamiento, empezar por enlace; Crear incidencia → evento precargado; Ver operación → panel de recursos y pendientes del evento. Filtros fecha, ciudad, proyecto, responsable y estado.

Capacidades: leer eventos en alcance, crear/editar, asignar cada tipo de recurso, cambiar estado. Contrato: [Eventos](FRONTEND_REQUIREMENTS_EVENTS.md).

## 9. Incidencias

Campos: ID, título, descripción, tipo, severidad, estado, cliente/proyecto/aplicación/recurso, reportante, asignado, apertura, actualización, resolución, solución, adjuntos, comentarios. Tipos propuestos: technical/operational/supplier/inventory/client/database/payment/other. Estados objetivo open/investigating/in_progress/resolved/closed; severidad low/medium/high/critical.

Botones: Crear → reporte; Asignar → responsable autorizado; Cambiar estado → transiciones de servidor; Comentar → historial; Adjuntar evidencia → almacenamiento autorizado; Resolver → solución y fecha obligatorias; Cerrar → confirmación según política. Reapertura debe acordarse, no heredar automáticamente la demo. Filtros estado, severidad, responsable, cliente/proyecto y fechas.

Capacidades: reportar, leer propias/equipo, asignar, resolver/cerrar, comentar/adjuntar. Mantener evidencia de quién cambió qué; no aceptar actor desde el formulario.

## 10. Aprobaciones

Campos: ID, solicitud origen, solicitante, tipo, descripción, cliente/proyecto, costo/moneda si permitido, impacto, fecha, aprobador, estado y motivo. Tipos candidatos: acceso, compra, proveedor, presupuesto, despliegue, permisos, servicio, renovación y acción crítica.

Botones: Ver detalle → solicitud y contexto; Aprobar → decisión autorizada con motivo; Rechazar → motivo; Solicitar información → devuelve pregunta al solicitante sin aprobación implícita; Agregar comentario → historial. Si aprobar activa una operación posterior, mostrar “pendiente de ejecución” hasta confirmación real. Filtros asignadas a mí, estado, tipo, fecha y proyecto.

Capacidades: leer decisiones asignadas, decidir por alcance/tipo/importe; separación solicitante/aprobador y delegación por definir. Owner tampoco omite esas reglas.

## 11. Documentos

Índice documental, no sustituto de Drive/NAS. Campos: ID, nombre, tipo, cliente, proyecto, responsable, fecha, versión, ubicación/enlace, visibilidad y estado. Tipos propuestos: brief, contrato, cotización, propuesta, acta, manual, entregable, procedimiento, técnico.

Botones: Registrar enlace → alta de metadata; Abrir → destino validado; Relacionar → vínculo autorizado; Actualizar metadata → nueva versión de ficha, no reescritura del archivo externo; Ver historial → versiones/cambios. No ofrecer Subir hasta acordar backend de archivos, cuotas, tipos y visibilidad. Filtros tipo, cliente/proyecto, responsable, estado, fecha.

Capacidades: leer metadata, abrir según proveedor, registrar, relacionar, editar y archivar. Acceder al índice no concede acceso al documento externo. Contrato: [Documentos](FRONTEND_REQUIREMENTS_DOCUMENTS.md).

## 12. Aplicaciones

Campos: nombre, descripción, cliente/proyecto, tipo, URL, estado, entorno, responsable, repositorio, hosting, servidor, dominios, bases, integraciones, último despliegue, alertas, incidencias, documentación y última revisión. Estados healthy/degraded/offline/maintenance/unknown; `maintenance` aún no está en el modelo actual.

Botones: Registrar/Editar → metadata si autorizado; Abrir aplicación → URL segura; Ver detalle → ficha; Reportar problema → incidencia contextual; Ver despliegues/bases/integraciones/documentación → listas relacionadas; Solicitar acceso → solicitud con destino. No abrir consolas administrativas por defecto. Filtros cliente/proyecto, estado, entorno, responsable y tipo.

Capacidades: lectura, gestión de metadata, solicitudes/reportes por separado. Mostrar origen y fecha del estado; unknown no es healthy.

## 13. Inventario

Campos: código, nombre, categoría, marca/modelo/serial, estado, ubicación, responsable, proyecto/evento, adquisición, valor autorizado, entrega, devolución e historial. Categorías propuestas abarcan computadores, tablets, celulares, cámaras, sonido, luces, lectores, scanners, producción, eventos, oficina, software, digital y otros; validar catálogo con Hero.

Estados: available/assigned/loaned/maintenance/damaged/retired/lost. Mantener separado estado físico de salud tecnológica cuando aplique.

Botones: Nuevo activo → alta; Asignar → receptor/contexto/plazo; Transferir → nueva custodia y aceptación según regla; Devolver → fecha/condición; Enviar a mantenimiento → motivo y responsable; Ver historial → movimientos. Filtros categoría, estado, ubicación, responsable, proyecto/evento. Capacidades de gestión/custodia separadas de lectura y lectura de valor.

## 14. Alertas

Campos: ID, categoría TECHNOLOGY/OPERATIONS/FINANCE/SECURITY/DEADLINE, severidad, recurso, cliente/proyecto, responsable, hora, estado, fuente y acción sugerida. Solo eventos reales y verificables; falta de telemetría se muestra como desconocida.

Botones: Abrir recurso → ficha; Ver incidencia → caso relacionado; Crear incidencia → contexto si aún no existe; acción sugerida → flujo autorizado específico, nunca un botón genérico sin efecto. Reconocer/cerrar alerta requiere contrato de estados y evidencia; no inventar monitoreo en cliente. Filtros categoría, severidad, fecha, estado y responsable.

## 15. Bases de datos

Dos vistas: internas y externas. Internas: empresa administradora, nombre, motor, proveedor, entorno, responsable, aplicación, estado, último backup, última revisión, clasificación y almacenamiento. Externas: nombre, propietario, tipo de fuente, responsable Hero, origen, sistema/aplicación, modo de acceso, dirección, última sincronización, estado, clasificación y autorización/vencimiento.

Botones: Internas/Externas → filtran catálogo; empresa → contexto autorizado (no seguridad basada en un selector local); Registrar/Editar → metadata sin conexiones ni secretos; Ver detalle → ficha; Ver personal/clientes/proyectos → enlace al módulo empresarial correspondiente cuando exista relación explícita. Una fuente de proveedores o clientes referencia al catálogo, no lo duplica.

Capacidades: consultar metadata técnica, gestionar catálogo, consultar autorizaciones según campo. No ofrecer ejecutar SQL, explorar datos sensibles o conectar fuentes sin flujo aprobado.

## 16. Respaldos

Campos: recurso, tipo, última ejecución, estado, proveedor, retención, última restauración verificada y responsable. Estados pending/running/completed/failed/unknown. Lista e historial con fecha, resultado y evidencia autorizada.

Botones: Ver detalle → ejecución; Ver historial → resultados del recurso; Reportar problema → incidencia contextual. No restauración directa ni botón “Ejecutar” sin autorización y backend aprobados. Capacidades: lectura de continuidad, lectura de evidencia; ejecución fuera del MVP. Filtros recurso, estado, fecha y responsable.

## 17. Despliegues

Campos: aplicación, cliente/proyecto, entorno, versión, commit, responsable, fecha, resultado, duración y cambios. Estados pending/running/success/failed/cancelled; no sustituir success por healthy del catálogo genérico.

Botones: Ver detalle → ejecución; Ver aplicación → ficha; Ver cambios → referencia autorizada; Ver errores → log depurado, sin tokens. No publicar producción ni rollback automático. Filtros aplicación/proyecto, entorno, resultado, fecha. Capacidades de lectura; acciones de release requieren diseño posterior.

## 18. Integraciones

Campos: nombre, proveedor, aplicación/proyecto, origen/destino, tipo, estado, última sincronización, responsable, dirección y errores recientes. Mapa de nodos/enlaces navegables derivado de relaciones reales, con lista equivalente accesible.

Botones: Ver origen/destino → ficha; Ver detalle → metadata; Ver ejecuciones → historial; Ver error → diagnóstico seguro; Registrar/Editar → metadata autorizada. No sincronizar ni reintentar escrituras externas desde un botón sin contrato. Sin keys, tokens o contraseñas. Filtros tipo, aplicación/proyecto, proveedor, estado, fecha.

## 19. Usuarios y permisos

Campos: nombre, correo, empleado/externo, estado, rol actual, área, último acceso, aplicaciones autorizadas, permisos efectivos, creación y autorizado por. El directorio de personas y las identidades son entidades separadas.

Botones: Ver usuario → ficha; Modificar permisos → propuesta validada por backend y confirmación del impacto; Suspender/Reactivar → transición auditada; Ver actividad → eventos autorizados. Definir salvaguardas de última cuenta administradora y cambios propios con Santiago. No mostrar como editable lo que solo viene de un permiso calculado.

Capacidades: consultar cuentas, gestionar membresías/roles dentro de organización y alcance aprobado; MFA/AAL2/RLS permanecen. Filtros estado, rol, área y tipo empleado/externo. Sin contraseñas en listados.

## 20. Costos y renovaciones

Campos: servicio, proveedor, aplicación/proyecto, costo, moneda, periodicidad, próxima fecha, responsable, estado, método de contratación y renovación automática. Tipos technology/domain/software/subscription/supplier_contract/other. Control operativo, no ERP.

Botones: Registrar/Editar → compromiso; Ver proveedor → ficha; Ver renovación → detalle/plazo; Crear alerta → regla autorizada con umbral y destinatario, no una notificación inventada. Filtros moneda, proveedor, responsable, proyecto, tipo y vencimiento. No sumar monedas distintas ni confundir presupuesto con gasto.

Capacidades: leer importes, gestionar compromisos y reglas por separado. No iniciar pagos.

## 21. Actividad

Campos: actor, acción, recurso, cliente/proyecto, fecha, resultado e identificador del evento. Fuente: auditoría real, no `sessionStorage`. Filtros usuario, módulo, acción, proyecto, fecha y resultado.

Botones: Abrir recurso → ficha si permitido; Ver evento → detalle depurado; Aplicar/limpiar filtros → consulta paginada. No editar ni borrar auditoría desde esta pantalla. Capacidades: consultar alcance autorizado; campos sensibles minimizados.

## 22. Notificaciones

Campos: ID, destinatario, tipo, título, recurso, fecha, leído, enlace y contexto mínimo. Tipos relevantes: solicitudes, asignaciones, proyectos, incidencias, aprobaciones, documentos, backups fallidos, aplicaciones caídas, renovaciones y proveedores.

Botones: Abrir → destino; Marcar leída → registro individual; Marcar todas → solo bandeja propia autorizada, definir si incluye todo el filtro; Filtrar → tipo/leído/fecha. Nunca usar la auditoría completa como bandeja ni enviar correos sin configurar canal y preferencias.

## 23. Guías y ayuda

Campos: título, tema, contenido, responsable editorial, actualización, enlaces relacionados y contacto oficial de soporte. Secciones: primeros pasos, solicitudes, problemas, clientes, proyectos, proveedores, acceso, publicación, backups, eventos y preguntas frecuentes.

Botones: Buscar → guía por tema; Expandir → contenido; Abrir procedimiento → documento autorizado; Contactar soporte → canal oficial por suministrar; Ir al módulo → pantalla correspondiente. Contenido contextual al módulo y permiso; no publicar procedimientos inventados.

## Regla de disponibilidad

Una acción propuesta solo se habilita cuando existen contrato, implementación, autorización y prueba. No colocar botones que respondan únicamente “próximamente”. Para dominios aún no conectados, mostrar estado de disponibilidad y una explicación breve, manteniendo los detalles de implementación en la documentación del equipo.
