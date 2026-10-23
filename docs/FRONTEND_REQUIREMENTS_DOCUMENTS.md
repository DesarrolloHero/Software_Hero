# FRONTEND REQUIREMENTS — DOCUMENTS

Estado: **propuesta, no implementada ni aprobada**. Prioridad 2. Aplican [convenciones comunes](FRONTEND_REQUIREMENTS_COMMON.md). `documents` ya identifica Guías y ayuda; proponer `document-library` para el índice sin romper la ruta histórica.

## Datos y DTO esperado

`DocumentRecordDto` propuesto: id, organizationId, name, documentTypeId, responsiblePersonId, documentDate, documentVersion opcional, locationUrl, visibility, status, createdAt, updatedAt, version. `documentVersion` es la versión del contenido externo declarada; `version` es control de concurrencia del registro. No tratarlas como equivalentes.

Relaciones propuestas: `DocumentRelationDto` con id, documentId, entityType, entityId. Tipos permitidos acordados: cliente, proyecto, evento, aplicación y proveedor. Un cliente no debe heredar automáticamente acceso a documentos de todos sus proyectos.

Tipos candidatos: brief, contrato, cotización, propuesta, acta, manual, entregable, procedimiento y documento técnico. Estados y visibilidad **pendientes de catálogo aprobado**: no inventar enums backend ni equiparar visibilidad interna a pública. DTO de lista incluye solo metadata autorizada; notas/historial si existen se consultan aparte.

## Acciones y operaciones requeridas

| Semántica                      | Entrada                                                              | Salida / efecto                                                               |
| ------------------------------ | -------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| GET colección/detalle          | ID o q, tipo, cliente/proyecto, responsable, estado, fecha y cursor. | Metadata autorizada y enlace permitido.                                       |
| GET historial                  | documentId, cursor.                                                  | Cambios del índice/versiones declaradas; no prometer historial del proveedor. |
| POST registro                  | Metadata, enlace y relaciones permitidas.                            | Registro; no sube/copía archivo externo.                                      |
| PATCH metadata                 | Campos editables, expectedVersion.                                   | Registro actualizado y evento.                                                |
| POST relación / PATCH relación | Documento y entidad válidos; retiro de relación según política.      | Vínculo autorizado; no cambia permisos externos.                              |
| PATCH estado/visibilidad       | Destino, motivo y versión si requiere.                               | Transición validada con advertencia de impacto.                               |

Abrir usa el enlace autorizado; no implica implementar un proxy que descargue URLs arbitrarias. No definir endpoints de subida hasta acordar fuente, almacenamiento, límites, tipos y política de acceso. Si se aprueban más adelante, crear contrato separado.

## Permisos, filtros, errores y relaciones

Capacidades: consultar metadata, registrar, editar, relacionar, cambiar visibilidad, archivar. Permisos del repositorio externo continúan siendo independientes. El índice nunca cambia compartición ni publica documentos por sí solo.

Filtros mínimos: nombre, tipo, cliente/proyecto, responsable y fecha; estado tras aprobar catálogo. Página/orden por fecha o nombre con desempate. Errores específicos: URL inválida/insegura, relación no autorizada, duplicado según criterio por acordar, visibilidad incompatible con relaciones, versión obsoleta, proveedor no accesible. No guardar tokens en URLs.

Criterios: Registrar enlace guarda solo metadata; Abrir dirige a ubicación válida; denegación externa tiene explicación sin inventar disponibilidad; cambio de relaciones no amplía autorización; historial identifica cambios del índice; ausencia de versión no se rellena ficticiamente.

## INFORMACIÓN NECESARIA

| Dato                                                      | Por qué                                                            | Pantalla               | Responsable sugerido         |
| --------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------- | ---------------------------- |
| Ubicación actual: Drive, NAS u otro y estructura          | Definir enlaces y acceso; no reemplazar almacenamiento sin motivo. | Índice y Abrir.        | Administración / Tecnología. |
| Tipos documentales y documentos que deben verse           | Catálogo y carga inicial.                                          | Documentos, proyectos. | Responsables documentales.   |
| Reglas de visibilidad y relación entre empresas/proyectos | Evitar difusión indebida.                                          | Ficha y relaciones.    | Kevin / Administración.      |
| Responsables y política de versión/archivo                | Mantener contenido confiable.                                      | Historial y edición.   | Propietarios documentales.   |
