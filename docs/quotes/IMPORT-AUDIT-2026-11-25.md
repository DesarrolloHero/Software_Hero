# Auditoría de la carga histórica — 2026-11-25

Archivo: `Copia de TODAS las cotizaciones de ejecutados.xlsx` (SHA-256 `a4286f4e…`, no incluido en el repo).

## Corrección a la documentación anterior

La conciliación "0 diferencias" de la Fase 3 comparó la base de prueba contra la fórmula `días × cantidad × valor unitario` (y `× costo unitario`), no contra las columnas VALOR TOTAL y COSTO TOTAL del archivo. Esa cifra no demuestra que la carga coincida con el Excel.

## Totales

|                              | Archivo (columnas de totales, vacías = 0) | Cargado (fórmula) |
| ---------------------------- | ----------------------------------------- | ----------------- |
| Venta, todas las filas       | 9 045 M                                   | —                 |
| Costo, todas las filas       | 28 469 M                                  | —                 |
| Venta, cotizaciones cargadas | 8 065 M                                   | 15 784 M          |
| Costo, cotizaciones cargadas | 28 339 M                                  | 35 161 M          |

## Diferencias por línea (3 066 líneas cargadas)

- VALOR TOTAL: 2 864 coinciden; **154 vacías en el archivo** (se calculan); **48 distintas**. En 48 líneas el valor unitario es 0 pero el total del archivo tiene valor (ej. fila 157, cotización 043-26: total 453 600). Al cargar quedan en 0: **pérdida de importe**.
- COSTO TOTAL: 1 509 coinciden; **1 293 vacías** (se tratan como 0); **264 distintas**. Ejemplos: fila 157 (043-26) archivo 58 320 000 contra fórmula 3 240 000; fila 248 (074-26) archivo 0 contra fórmula 350 000.
- Cotización 036-26: la columna VALOR TOTAL está vacía en ítems de 1 900 M, 1 350 M, etc. La fórmula los calcula y explican la mayor parte de la diferencia de venta.

## Gaseosas Lux SAS

El nombre aparece en la columna **Cliente** (P), en 170 filas de 80 cotizaciones, no en proveedor.
Las 9 líneas con el problema de costo unitario (cotizaciones 038-26 a 043-26, 045-26 y 074-26 a 077-26) tienen en el propio archivo COSTO TOTAL = COSTO UNITARIO × CANTIDAD, y el costo unitario ya es el total del servicio. La revisión externa es correcta en este punto.

## Otros datos verificados

- Códigos con espacio al final: 26 (confirmado).
- Código con doble guion `964--26`: confirmado.
- Códigos de 2025: 3 (no 10). Códigos que terminan en -27 a -30: 9 (no 10).
- Fechas: 481 vacías, 32 texto, 11 hora sin fecha, 4 número, 2 de 2025, 3 061 de 2026. No se encontró ninguna fecha de 1970 en las celdas leídas.

## Decisión pendiente

No cargar en la base remota hasta resolver cuál es la fuente de verdad para importes:

1. Corregir el Excel en origen (9 líneas de costo, valores unitarios en 0 con total, columnas vacías), con el responsable de la carga (Giro).
2. Conservar en la base los totales originales del archivo junto a los calculados, para trazabilidad, y marcar las líneas en conflicto.
