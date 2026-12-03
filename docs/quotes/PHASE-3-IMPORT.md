# Fase 3 — Migración histórica

Archivo: `Copia de TODAS las cotizaciones de ejecutados.xlsx` (no se incluye en el repositorio).

## Herramientas

- `scripts/import-quotes.py`: lee el Excel, normaliza, valida y, con `--execute`, carga por lotes con `SUPABASE_SECRET_KEY` (solo en un equipo autorizado). Sin `--execute` no escribe en ninguna base.
- Función `quote_import_historical` (migración `202611270001_quote_imports.sql`): transaccional por lote. Si una cotización ya existe, la omite y la cuenta; no sobrescribe.
- Tabla `quote_imports`: nombre del archivo, SHA-256, conteos y rechazos. No guarda datos de clientes.

## Resultados de la simulación

- Filas con contenido: 3 591. Filas vacías: 870. Encabezados repetidos dentro de la hoja: 1.
- Cotizaciones listas: 457. Líneas listas: 3 066.
- Filas en grupos rechazados: 524, en 95 grupos:
  - 92 grupos sin fecha de ejecución en ninguna línea.
  - 2 grupos con ejecutivo inconsistente o vacío.
  - 1 grupo (811-26) con valores de dinero en la columna Cant.
- Explicación de filas: 3 066 cargadas + 524 rechazadas + 1 encabezado = 3 591. Sin filas sin explicar.
- Advertencias principales: 1 470 líneas sin costo unitario (alerta histórica), 1 622 sin proveedor, 266 con valor /bin/zsh (cortesía con motivo "No registrado (importación)"), 57 con costo mayor a 1,5 veces la venta (alerta crítica).

## Pruebas (base de prueba PGlite con todas las migraciones)

- Carga completa: 457 cotizaciones y 3 066 líneas. PASS.
- Segunda carga del mismo archivo: 0 creadas, 457 omitidas. PASS (idempotencia).
- Conciliación base contra fórmula (días × cantidad × valor unitario): 0 diferencias. PASS.
- Conciliación base contra las columnas VALOR TOTAL y COSTO TOTAL del archivo: **FAIL**. 48 valores y 264 costos distintos; 154 valores y 1 293 costos vacíos en el archivo. Ver `docs/quotes/IMPORT-AUDIT-2026-11-25.md`.
- Registro en `quote_imports`: PASS.
- Carga en la base remota de Supabase: **NOT TESTED**. Requiere autorización explícita, la clave de servicio local y aplicar `202611270001_quote_imports.sql` primero.
- Pantalla `/quotes/import` (cargar archivo desde el navegador, mapeo de columnas, vista previa): **NOT TESTED / no implementada**. La carga se hace por script.

## Decisiones tomadas por defecto (pendientes de confirmar)

- Las 57 líneas con costo sospechoso se cargan tal cual, como alerta crítica, porque la spec pide conservar las alertas históricas.
- El grupo 811-26 no se carga hasta corregir el archivo.
- Valores unitarios y costos se redondean a centavos; el número de casos se reporta.
- Nombre del evento: "Cotización histórica <código>". Fecha de cotización = fecha de ejecución. El archivo no las trae.
