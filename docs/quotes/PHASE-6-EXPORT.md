# Fase 6 — Exportación

## Implementado

- CSV desde `/quotes/export` con los filtros activos: encabezado de cotizaciones y detalle de líneas.
- Archivo con BOM UTF-8, para abrir correctamente en Excel.
- Cabecera `Cache-Control: private, no-store`.

## Pendiente

- Exportación a Excel (.xlsx). Hoy solo CSV.
- Exportar un solo nivel (solo encabezados o solo detalle) desde la interfaz.

## Pruebas

- Escape de comas, punto y coma, comillas y saltos de línea; forma del encabezado y del detalle (pruebas unitarias en `src/lib/quotes/export.test.ts`): PASS.
- Exportación con los filtros activos desde la interfaz: NOT TESTED.
- Descarga desde el navegador: NOT TESTED.
