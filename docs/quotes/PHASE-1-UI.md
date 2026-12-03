# Fase 1 — Diseño visual del módulo de cotizaciones

## Cambios

- Tokens de color con la paleta del prompt, en `src/app/quotes/quotes.css`, bajo `.quotes-page`:
  - Claro: fondo #F4F7FC, superficie #FFFFFF, primario #145CFF, texto #10213F, secundario #64748B, bordes #DFE8F7.
  - Oscuro: fondo #071225, superficie #101F38, superficie 2 #162945, primario #3285FF, texto #F1F5FF, secundario #A7B5CA, bordes #263C5D.
  - El modo oscuro sigue la misma regla que el resto de la app: `prefers-color-scheme` y `data-theme="dark"`.
- Botones, filtros, tarjetas de indicadores y tablas usan los tokens. Se quitaron los colores fijos anteriores (#1d1d1f).
- Indicadores de la portada calculados desde la base: cotizaciones, ítems, clientes y ejecutivos.

## Pendiente

- Los tokens de cotizaciones no están unificados con el sistema de temas global del repo (`0b76db8`). Hay que mapearlos al mismo sistema, sin crear un segundo sistema de temas.
- Los colores de éxito, advertencia y error (#16A36A, #E9A23B, #E05252) están definidos como tokens, pero las insignias usan sus colores anteriores.

## Pruebas

- Typecheck, lint y pruebas unitarias del repo: PASS (154 pruebas).
- Revisión visual en modo claro y oscuro en el navegador: NOT TESTED.
- Diseño responsive: NOT TESTED.

## Rediseño según maqueta (2026-11-24)

Aplicado en `/quotes` y `/quotes/new`:

- Encabezado con "Exportar CSV" y "+ Nueva cotización".
- Cuatro indicadores desde la base: Cotizaciones únicas, Ítems (filas), Clientes, Ejecutivos.
- Panel "Filtros de búsqueda" con los campos principales visibles (código, cliente, ejecutivo, fecha de ejecución, proveedor, categoría, rango de valor). Los filtros avanzados se despliegan aparte.
- Filas expandibles con los ítems de cada cotización.
- Paginación numerada con "Mostrando X – Y de Z cotizaciones" y selector de filas por página (10, 25, 50, 100).
- Formulario con tarjetas: Información general, Ítems (tabla con duplicar y eliminar, con confirmación) y Resumen financiero (venta, costo, utilidad, margen).
- Botones "Guardar borrador" y "Enviar cotización" para borradores. Una cotización ya enviada o aprobada solo muestra "Guardar cambios".

Diferencias con la maqueta, deliberadas porque no existen en el modelo o no están aprobadas:

- **Vigencia (días)**, **Proveedor principal** y **Categoría de encabezado**: no existen en el Excel ni en la base. La categoría es por ítem. No se inventan.
- **Estado "En revisión"**: no existe en la spec ni en la base. Pendiente de la decisión de estados.
- **Pedidos, Proyectos y Facturación** en el menú: son otros módulos; no se implementan aquí.
- **Agrupar por** y **Más recientes**: el orden se cambia haciendo clic en los encabezados de la tabla.
- Los botones del formulario están en el pie, no en el encabezado.
- Los indicadores de la maqueta (552, 3 591, 50, 8) coinciden con la inspección del Excel. En la base actual muestran solo lo cargado: 0 hasta que se importe el histórico.

Pruebas: tipos, lint y pruebas unitarias del repo, PASS. Comparación visual con la maqueta en modo claro y oscuro: **NOT TESTED**.
