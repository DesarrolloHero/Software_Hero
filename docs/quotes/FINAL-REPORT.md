# Informe final — Módulo de cotizaciones

Fecha: 2026-11-24. Estados: PASS, FAIL, BLOCKED, NOT TESTED.

## Resumen

El módulo tiene base de datos, consultas, alta, edición, anulación, duplicación, exportación CSV y el importador del histórico. La carga del histórico a la base remota **no se ha ejecutado**: requiere tu autorización y tu clave de servicio local. Los estados (fase 5) están bloqueados por una decisión pendiente. La pantalla de importación en el navegador no existe todavía.

## Arquitectura existente

- Rutas: `/quotes`, `/quotes/new`, `/quotes/[code]`, `/quotes/[code]/edit`, `/quotes/dashboard`, `/quotes/export`. `/workspace/pricing` redirige a `/quotes`.
- Datos: `quotes`, `quote_lines`, `quote_audit`, catálogos `quote_clients`, `quote_executives`, `quote_suppliers`, `quote_categories`, y `quote_imports`.
- Funciones: `quote_save`, `quote_cancel`, `quote_import_historical`.
- Permisos: `view_quotes`, `manage_quotes`, `approve_quote_margin` (definido, sin aplicar).

## Archivos creados o modificados

- Migraciones: `202611180001_request_alerts.sql`, `202611240001_quotes.sql`, `202611250001_quote_permissions.sql`, `202611260001_quote_write.sql`, `202611270001_quote_imports.sql`.
- Código: `src/app/quotes/`, `src/lib/quotes/`, `src/server/quotes/`, `scripts/import-quotes.py`.
- Modificados: `src/contracts/identity.ts` (permisos), `src/lib/workspace/model.ts` (menú), pruebas de navegación y de contrato.
- Documentación: `docs/quotes/PHASE-0-AUDIT.md` a `PHASE-6-EXPORT.md`.

## Histórico

- Filas en el Excel: 3 591 con contenido (870 vacías, 1 encabezado repetido).
- Cotizaciones listas: 457. Líneas listas: 3 066. Grupos rechazados: 95 (524 filas).
- Explicación completa de filas: sin filas sin explicar.
- Carga en base de prueba: 457 cotizaciones y 3 066 líneas. Conciliación con la fórmula: 0 diferencias. Con los totales del archivo: no conciliada.
- Segunda carga: 0 creadas, 457 omitidas (idempotencia).

## Pruebas

| Prueba                                                                    | Estado                                |
| ------------------------------------------------------------------------- | ------------------------------------- |
| Pruebas unitarias del repo (157)                                          | PASS                                  |
| Typecheck y lint                                                          | PASS                                  |
| Permisos y RLS (base de prueba)                                           | PASS                                  |
| Escritura, bloqueos, consecutivo, bitácora (base de prueba)               | PASS                                  |
| Importación del Excel en base de prueba                                   | PASS                                  |
| Conciliación base contra fórmula                                          | PASS                                  |
| Conciliación base contra totales del archivo                              | FAIL (ver IMPORT-AUDIT-2026-11-25.md) |
| Idempotencia de reimportación                                             | PASS                                  |
| Exportación CSV (formato y escape)                                        | PASS                                  |
| Importación del Excel en Supabase remoto                                  | NOT TESTED                            |
| Pantalla de importación en navegador                                      | NOT TESTED (no implementada)          |
| Búsqueda, filas expandibles, duplicar y temas claro y oscuro en navegador | NOT TESTED                            |
| Crear cotización con varias líneas en navegador                           | NOT TESTED                            |
| Permisos por rol distinto de owner                                        | NOT TESTED                            |
| Exportación a Excel                                                       | BLOCKED (no implementada)             |
| Estados y transiciones completas                                          | BLOCKED (decisión pendiente)          |

## Problemas encontrados y corregidos

- `lpad` truncaba códigos de cuatro dígitos (1079 se convertía en 107).
- Una línea podía cambiar de cotización (upsert por id).
- El control de costo y proveedor se evaluaba antes de guardar las líneas.
- La importación no era idempotente.
- Valores monetarios con más de dos decimales no coincidían con la base.
- El reporte de rechazos no listaba todas las filas del grupo.

## Limitaciones

- Ver `PHASE-*.md`. Las principales: búsqueda sobre todas las cotizaciones en memoria; sin Excel; sin pantalla de importación; permisos solo para owner; estados sin decidir; 811-26 sin cargar; 57 líneas con costo sospechoso cargadas como alerta.

## Pasos para completar

1. Aplicar `supabase/migrations/202611270001_quote_imports.sql` en Supabase (después de las anteriores de cotizaciones).
2. Confirmar que quieres cargar el histórico a la base indicada, y ejecutar el script con tu clave de servicio en `.env.local`:
   `python3 scripts/import-quotes.py "<ruta del Excel>" --out "<carpeta fuera del repo>" --execute`
3. Verificar en `/quotes`: conteo, búsqueda, detalle y totales contra el reporte.
4. Decidir los estados y la matriz de roles.
