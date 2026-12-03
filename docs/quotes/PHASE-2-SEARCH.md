# Fase 2 — Buscador de cotizaciones

## Cambios

- Búsqueda con debounce: el formulario se envía 350 ms después del último cambio (`src/app/quotes/search-form.tsx`). El botón "Aplicar filtros" sigue disponible.
- Filas expandibles: cada cotización tiene un bloque desplegable con sus ítems (categoría, descripción, días, cantidad, valores, proveedor, costo y utilidad). Funciona sin JavaScript (`<details>`).
- Paginación: 10, 25, 50 o 100 filas (parámetro `tamano`, validado en `src/lib/quotes/params.ts`). Texto "Mostrando X–Y de Z cotizaciones".
- Acción "Duplicar": abre `/quotes/new?from=CÓDIGO` con encabezado y líneas copiados. Las líneas se guardan sin id, así la base asigna nuevos y la original no cambia. El código se asigna al guardar.
- Búsqueda y filtros siguen consultando la base de datos a través del servidor, no el Excel.

## Pruebas

- Pruebas unitarias del parseo de parámetros, incluido el tamaño de página: PASS.
- Typecheck y lint: PASS.
- Comportamiento del debounce, las filas expandibles y la duplicación en el navegador: NOT TESTED.

## Limitaciones

- El filtrado y el ordenamiento se hacen en el servidor sobre todas las cotizaciones de la organización, no en la base. Es suficiente para el volumen actual, pero hay que pasarlo a consultas SQL con índices cuando el volumen crezca.
- La búsqueda por texto de líneas recorre las descripciones en memoria.
- Los ítems se cargan para todas las cotizaciones de la página; no hay carga bajo demanda.
