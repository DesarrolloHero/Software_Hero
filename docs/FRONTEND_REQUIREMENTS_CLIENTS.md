# FRONTEND REQUIREMENTS — CLIENTS

Estado: **propuesta, no implementada ni aprobada**. Prioridad 1. Aplican [convenciones comunes](FRONTEND_REQUIREMENTS_COMMON.md) y [pantallas](FRONTEND_SCREEN_SPEC.md). No existe DTO/API de clientes en el commit inspeccionado.

## Datos y DTO esperado

Propuesta conceptual de `ClientDto`:

| Campo                                | Tipo / propósito                                                           |
| ------------------------------------ | -------------------------------------------------------------------------- |
| id, organizationId                   | ID del registro y contexto autorizado.                                     |
| commercialName                       | string; nombre visible requerido.                                          |
| legalName, taxId                     | string o null; obligatoriedad por estado/jurisdicción por acordar.         |
| status                               | prospect / active / inactive / archived, catálogo del encargo por validar. |
| industry, city, country, website     | string o null; país/categorías normalizados por acordar.                   |
| accountOwnerId                       | Referencia al responsable; confirmar persona o cuenta y si es obligatorio. |
| relationshipStartedOn                | fecha o null.                                                              |
| notes                                | texto autorizado o null; límites acordados.                                |
| lastActivityAt, createdAt, updatedAt | instantes; la primera puede ser null; emitidos por servidor.               |
| version                              | número para concurrencia propuesta.                                        |

`ClientContactDto`: id, clientId, name, jobTitle, area, email, phone, preferredChannel, projectId opcional, notes permitidas, version. Validar correo/teléfono si se suministran; no inferir datos personales. Los listados no incluyen todas las notas ni contactos por defecto.

`ClientDetailDto`: cliente y resúmenes/referencias autorizadas a contactos, proyectos, eventos, aplicaciones, documentos, proveedores y actividad. Pestañas extensas se consultan/paginan aparte. No serializar árboles completos ni duplicar entidades.

## Acciones y operaciones requeridas

| Semántica                      | Entrada                                                                 | Salida / efecto                                             |
| ------------------------------ | ----------------------------------------------------------------------- | ----------------------------------------------------------- |
| GET colección                  | Contexto, q, estado, responsable, ciudad/industria, orden y cursor.     | Página de resúmenes autorizados.                            |
| GET detalle                    | clientId.                                                               | Ficha o error neutro.                                       |
| GET relaciones                 | clientId, pestaña, filtros/cursor.                                      | Página del dominio relacionado con sus permisos.            |
| POST cliente                   | Nombre y campos editables aprobados, clave de idempotencia si acordada. | DTO creado, ID estable y evento.                            |
| PATCH cliente                  | ID, campos permitidos, versión esperada.                                | DTO actualizado o conflicto; actor no viene del cliente.    |
| POST contacto / PATCH contacto | Cliente, contacto autorizado, versión al editar.                        | Contacto guardado sin alterar proyecto ajeno.               |
| PATCH transición               | Estado destino, versión y motivo cuando aplique.                        | Archivar/reactivar según regla aprobada; no borrado físico. |

No se define URL unilateralmente. Crear proyecto desde cliente delega en el contrato de Proyectos; registrar documento en Documentos. Archivo con proyectos activos necesita política empresarial; no propagar archivo en cascada.

## Permisos, filtros, estados y errores

Capacidades a acordar: lectura por asignación/equipo/organización, alta, edición, contactos, archivo. Ver NIT/contacto requiere política de campo si aplica. No asignarlas a roles existentes de forma automática.

Filtros mínimos: búsqueda por nombre/código permitido, estado, responsable. Ciudad/industria solo si catálogo fiable. Orden por nombre/actividad, siempre con desempate. Estados UI: carga, vacío, sin coincidencias, no conectado, denegado, error, éxito. Estados de negocio anteriores necesitan matriz de transición; un prospect puede carecer de datos fiscales que un active sí requiere.

Errores específicos propuestos: duplicado fiscal dentro del ámbito acordado, responsable inválido, transición bloqueada por relaciones, versión obsoleta, contacto/proyecto de otro cliente. Resolver duplicados en servidor sin filtrar datos de otra organización.

## Relaciones y aceptación

Cliente 1:N contactos y proyectos; relaciones autorizadas con proveedores/documentos; eventos pueden heredarse por proyecto según regla aprobada. No duplicar un cliente por figurar en Bases externas.

Criterios: guardar y recuperar tras recarga; listado paginado; ficha enlaza proyectos correctos; usuario sin gestión no puede mutar ni por petición directa; archivo conserva referencias; no se muestra información de otro contexto.

## INFORMACIÓN NECESARIA

| Dato                                                              | Por qué                                     | Pantalla           | Responsable sugerido      |
| ----------------------------------------------------------------- | ------------------------------------------- | ------------------ | ------------------------- |
| Catálogo real con nombre, razón social, NIT, estado y responsable | Alta/importación y unicidad.                | Clientes.          | Cuentas / Administración. |
| Contactos principales y observaciones permitidas                  | Relación operativa con cliente.             | Contactos.         | Responsables de cuenta.   |
| Proyectos históricos a incorporar                                 | Relaciones y actividad inicial verificable. | Cliente/Proyectos. | Operaciones.              |

Pendiente: acordar DTO, operaciones, permisos, unicidad, archivo y datos iniciales con Santiago/Nicolás antes de crear fixtures o código.
