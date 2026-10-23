# FRONTEND REQUIREMENTS — PROJECTS

Estado: **propuesta, no implementada ni aprobada**. Prioridad 1, después del catálogo mínimo de clientes. Aplican [convenciones comunes](FRONTEND_REQUIREMENTS_COMMON.md).

## Datos y DTO esperado

`ProjectDto` propuesto: id, organizationId, code, name, clientId, status, projectTypeId, responsiblePersonId, startsOn, estimatedEndsOn, priority, description, objective, budget opcional, createdAt, updatedAt, version. `budget` separa amount y currency; omitir si no autorizado. Obligatoriedad sugerida: nombre/cliente/responsable/estado, a confirmar con Hero. Fechas estimadas pueden ser null; fin no precede a inicio.

Estados candidatos: planning, active, on_hold, completed, cancelled, archived. Prioridad low/medium/high/critical, por confirmar para proyectos. Tipos se consultan de catálogo, no texto técnico fijo.

DTO de relaciones propuestos:

- `ProjectPersonAssignment`: id, projectId, personId, responsibility, assignedAt, endedAt opcional, version. Empleado asignado no recibe permisos de sistema automáticamente.
- `ProjectSupplierAssignment`: id, projectId, supplierId, service, responsiblePersonId, status, version; catálogo de estados pendiente.
- `ProjectResourceAssignment`: id, projectId, resourceType, resourceId, fechas/cantidad cuando aplique; disponibilidad validada por dominio.
- `ProjectMilestone`: id, projectId, title, dueAt, responsiblePersonId, status; mínimos y estados por acordar. No inventar porcentaje completado.
- Detalle: resúmenes y referencias autorizadas a equipo, proveedores, eventos, recursos, documentos, solicitudes, incidencias, aprobaciones, costos y actividad; consultas paginadas por pestaña.

## Acciones y operaciones requeridas

| Semántica             | Entrada                                                                      | Salida / efecto                                                        |
| --------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| GET colección/detalle | ID o filtros: q, cliente, responsable, miembro, estado, tipo, fecha, cursor. | Resúmenes o ficha en alcance.                                          |
| GET pestaña           | Proyecto, tipo de relación, cursor y filtros.                                | Relaciones autorizadas paginadas.                                      |
| POST proyecto         | Campos editables, clientId y responsable válidos.                            | Proyecto creado y auditoría.                                           |
| PATCH proyecto        | Campos editables, expectedVersion.                                           | Actualización o conflicto.                                             |
| POST asignación       | Persona/proveedor/recurso existente, responsabilidad/servicio/fechas.        | Vínculo estable; no creación implícita de usuario/proveedor.           |
| PATCH asignación      | Fin, responsabilidad o fechas autorizadas, versión.                          | Historial conservado; no borrar relaciones históricas silenciosamente. |
| POST/PATCH hito       | Datos aprobados del hito.                                                    | Seguimiento real, no decorativo.                                       |
| PATCH transición      | Destino, motivo, versión.                                                    | Cierre/pausa/cancelación/archivo según reglas y pendientes.            |

URLs y elección REST/Actions pendientes. Solicitud/incidencia/documento se crean a través de su propio contrato con contexto del proyecto; no duplicar lógica en Proyectos.

## Permisos, filtros, estados y errores

Capacidades: leer proyectos asignados/equipo/organización, crear/editar, asignar personas/proveedores/recursos, cambiar estado, consultar presupuesto. Responsabilidad de proyecto no implica owner. La visibilidad de una pestaña requiere permiso de su dominio.

Paginación/errores comunes. Conflictos específicos: código duplicado en contexto, cliente o persona fuera de alcance, asignación duplicada/solapada, fecha inválida, proyecto archivado, versión obsoleta, transición bloqueada por entregables/pendientes. Política de cierre y cancelación por acordar; mostrar bloqueadores sin permitir bypass.

Filtros: cliente, miembro, responsable, estado, tipo, rango de fecha y prioridad si acordada. Orden inicial propuesto por próxima fecha, luego ID; fechas desconocidas separadas. No convertir falta de fecha en vencimiento.

## Relaciones y aceptación

Cliente 1:N proyectos. Proyecto N:M personas/proveedores/recursos mediante asignaciones. Proyecto 1:N eventos/casos/hitos; documentos pueden relacionarse con varios proyectos si se aprueba visibilidad. Cliente del evento debe concordar con el del proyecto o justificarse mediante regla explícita.

Criterios: ficha recorre cliente-equipo-caso sin perder contexto; alta no inventa personas; cambios concurrentes no se pisan; presupuesto ausente en payload no autorizado; archivo no elimina historial; panel obtiene pendientes reales de estas relaciones.

## INFORMACIÓN NECESARIA

| Dato                                              | Por qué                                 | Pantalla           | Responsable sugerido      |
| ------------------------------------------------- | --------------------------------------- | ------------------ | ------------------------- |
| Tipos, códigos, estados y mínimos oficiales       | DTO y formulario útiles.                | Alta y listado.    | Operaciones.              |
| Proyectos, responsables, equipo y fechas vigentes | Carga real y panel personal.            | Ficha y panel.     | Responsables de proyecto. |
| Hitos, entregables y regla de cierre              | Definir seguimiento y transiciones.     | Resumen/Operación. | Líderes / Kevin.          |
| Uso de presupuestos y personas autorizadas        | Separar control operativo y financiero. | Proyecto/Costos.   | Administración / Kevin.   |
