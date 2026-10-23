# Convenciones propuestas para contratos operativos

Estado: **BORRADOR PARA ACUERDO NICOLÁS / SANTIAGO**. No constituye aprobación ni crea endpoints, permisos, tablas o fixtures. Los campos a continuación expresan necesidades del frontend; Santiago confirmará nombres, nulabilidad, validación y almacenamiento antes de usarlos en código.

## Reglas comunes

- Reutilizar identidad y permisos efectivos actuales; AAL2, perfil/membresía activos y aislamiento de organización. El servidor valida las relaciones y alcance de cada operación, incluyendo owner.
- Separar cuenta de acceso (`userId`), persona laboral (`personId`) y organización (`organizationId`). No usar nombre o correo como clave de relación.
- ID opaco estable; UUID si así se acuerda. Fechas de calendario `YYYY-MM-DD`; instantes ISO 8601 UTC; zona horaria para eventos. `null` es dato ausente, no cero ni cadena ficticia. Dinero requiere importe y moneda; precisión por acordar.
- DTO de lectura distinto al de creación/edición. Actor, timestamps, organización efectiva, auditoría y capacidades los determina el servidor. PATCH usa lista explícita de campos, nunca un objeto arbitrario.
- Propuesta de lectura: `data` con DTO, `meta.requestId`; para colecciones añadir `meta.page = { nextCursor: string|null, hasMore: boolean }`. Cursor opaco, orden estable con ID de desempate, límite sugerido 25 (máximo 100), sujeto a acuerdo.
- Filtros se validan y aplican antes de paginar. Cambiarlos reinicia cursor. Búsqueda y relaciones no devuelven objetos o conteos fuera del alcance del usuario.
- Propuesta de concurrencia: `version: number` emitido por servidor y `expectedVersion` en mutaciones. Conflicto conserva formulario y permite recargar/comparar. Idempotencia para altas/decisiones/asignaciones debe acordarse antes de reintentos automáticos.
- Capacidades de UI pueden viajar como `allowedActions` o venir de permisos efectivos; mecanismo pendiente. El servidor vuelve a comprobarlas en cada mutación.
- La auditoría registra actor/contexto/acción/objeto/fecha/resultado; definir consistencia transaccional. No esperar a implementar la pantalla Actividad para auditar.
- Fixtures nuevos solo después de aprobar el contrato: tipados y marcados **DEMO DATA**, sin información empresarial inventada y sin activación automática en sesiones reales.

## Operaciones, transporte y errores

Cada ficha enumera GET/POST/PATCH como semántica requerida, **sin fijar URL**. Santiago decidirá con Nicolás si expone REST, Server Actions o un servicio de servidor; no implementar ambas superficies innecesariamente. Guardar la versión final del contrato con aprobación y pruebas conjuntas.

Respetar el envelope existente de error con código/mensaje/requestId. Los códigos siguientes son categorías propuestas, no cambios a `apiErrorCodes`:

| Categoría                                            | Respuesta esperada para UI                                                      |
| ---------------------------------------------------- | ------------------------------------------------------------------------------- |
| Sesión/MFA/membresía                                 | Reutilizar códigos actuales y destino seguro; no ocultar como lista vacía.      |
| Validación                                           | Mensaje por campo, conservar entrada; no imprimir payload privado.              |
| Permiso                                              | Acceso denegado; ocultar acciones pero también rechazar petición directa.       |
| No encontrado                                        | Mensaje neutro para recurso inexistente o fuera de alcance, según política.     |
| Duplicado / versión / transición / relación inválida | Conflicto explicable sin filtrar información de otra organización.              |
| Límite de solicitudes                                | Aviso y reintento conforme a política del servidor.                             |
| Servicio/red                                         | Indisponible, no credenciales incorrectas ni colección vacía; requestId seguro. |

Asignación exacta de códigos y estados HTTP pendiente. No ampliar enums ejecutables por esta documentación. Enlaces externos HTTP(S) sin credenciales, protocolos ejecutables ni tokens en query. El índice no concede acceso al proveedor externo. Adjuntos y subida son un contrato aparte: almacenamiento, visibilidad, tamaño, tipos, expiración y eliminación pendientes.

## Aprobación requerida antes de integración

Por módulo: DTO completo y validadores; GET/POST/PATCH y rutas/acciones finales; estados y transiciones; campos obligatorios/opcionales/privados; capacidades y alcance; filtros/paginación/orden; errores; relaciones; auditoría; concurrencia; fuente/importación; ejemplos ficticios validados; pruebas de dos organizaciones. Registrar aceptación de Nicolás y Santiago y decisiones de negocio del responsable correspondiente.
