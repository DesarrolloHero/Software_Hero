# FRONTEND REQUIREMENTS — EVENTS

Estado: **propuesta, no implementada ni aprobada**. Prioridad 2. Se refiere a eventos producidos por Hero, no a los eventos de actividad de `WorkspaceData.events`. Aplican [convenciones comunes](FRONTEND_REQUIREMENTS_COMMON.md).

## Datos y DTO esperado

`BusinessEventDto` propuesto: id, organizationId, name, clientId, projectId, startsAt, endsAt opcional, timeZone, venueName, city, responsiblePersonId, status, expectedCapacity opcional, createdAt, updatedAt, version. IDs/fechas y obligatoriedad por acordar. Aforo entero no negativo; desconocido es null. Zona explícita; no interpretar una hora local como UTC.

Detalle: equipo con responsabilidades/turnos; proveedores con servicio/estado; inventario con intervalos/cantidad; aplicaciones; referencias a registro/ticketing/pagos; documentos; incidencias; actividad. Son vínculos a dominios canónicos, no copias ni credenciales. Pagos aquí es referencia al sistema, no DTO financiero sensible.

Estados propuestos: planning, confirmed, in_progress, completed, cancelled. Matriz de transición y requisitos de confirmación pendientes. Evento sin proyecto: Hero debe decidir si se admite; no asumirlo.

## Acciones y operaciones requeridas

| Semántica                   | Entrada                                                                   | Salida / efecto                                                        |
| --------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| GET colección/detalle       | Evento o q, fecha, ciudad, cliente/proyecto, responsable, estado, cursor. | Lista/ficha autorizadas.                                               |
| GET operación               | Evento, sección, cursor.                                                  | Equipo, proveedores, activos, documentos e incidencias según permisos. |
| POST evento                 | Datos aprobados y referencias válidas.                                    | Evento creado con ID y auditoría.                                      |
| PATCH evento                | Metadata/horario, versión.                                                | DTO actualizado; detectar impacto de cambiar fechas con reservas.      |
| POST asignación             | Tipo, entidad, responsabilidad/servicio, intervalo/cantidad aplicable.    | Asignación tras validar disponibilidad.                                |
| PATCH asignación            | Datos/cancelación autorizados, versión.                                   | Historial y disponibilidad coherentes.                                 |
| POST relación de aplicación | applicationId y finalidad/tipo aprobados.                                 | Relación; no concede acceso técnico.                                   |
| PATCH transición            | Estado/motivo/versión.                                                    | Transición permitida; cancelación no borra historial.                  |

No fijar URLs ni crear APIs unilateralmente. Documentos e incidencias delegan en sus contratos. No habilitar transacciones de pagos o ticketing con esta especificación.

## Permisos, filtros, errores y relaciones

Capacidades: lectura por asignación/ámbito, gestión de evento, asignación de equipo/proveedor/inventario, relación de aplicación, transición. Cada recurso conserva sus restricciones. Personal operativo no recibe permisos técnicos por ver un evento.

Filtros y cursor comunes; ordenar por fecha/ID. Errores específicos: fin anterior al inicio, zona inválida, aforo inválido, proyecto/cliente incompatibles, recurso fuera de contexto, reserva solapada, actualización concurrente y cambio de fecha con reservas sin resolver. Reglas de liberación de inventario al cancelar por acordar; no realizar borrado en cascada.

Criterios: muestra fechas locales correctas; reservas conflictivas se rechazan en servidor; operaciones enlazan registros existentes; documentos/costos privados no aparecen por pertenecer al evento; cambios dejan historial.

## INFORMACIÓN NECESARIA

| Dato                                               | Por qué                                   | Pantalla                 | Responsable sugerido        |
| -------------------------------------------------- | ----------------------------------------- | ------------------------ | --------------------------- |
| Tipos de evento y datos antes/durante/después      | Formulario y vista operativa.             | Evento.                  | Producción / Operaciones.   |
| Eventos, horarios, lugares y responsables          | Planificación verificable.                | Agenda/listado.          | Responsables de producción. |
| Reglas de asignación, cancelación y disponibilidad | Evitar recursos comprometidos dos veces.  | Operación/Inventario.    | Operaciones.                |
| Sistemas de registro/ticketing/pagos usados        | Relaciones reales sin implementar cobros. | Aplicaciones del evento. | Tecnología / Producción.    |
