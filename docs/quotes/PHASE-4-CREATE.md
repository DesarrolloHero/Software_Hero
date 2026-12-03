# Fase 4 — Creación manual

## Implementado

- Formulario en `/quotes/new` con encabezado (cliente, ejecutivo, evento, fechas, estado inicial, factura, observaciones) y líneas múltiples.
- Cada línea: categoría, proveedor, descripción, días, cantidad, valor unitario, costo unitario, cortesía con motivo y aprobador.
- Cálculo en vivo de venta, costo y margen por línea y en el resumen. Los cálculos finales los hace la base; el formulario solo muestra.
- Botones: agregar línea, duplicar línea (copia sin id), quitar línea.
- Duplicar cotización completa desde la lista (`/quotes/new?from=CÓDIGO`).
- Validación en el servidor (zod y reglas de dominio) y en la base (triggers y restricciones).
- Código automático NNN-AA por año, sin duplicados.

## Pendiente

- Selectores con búsqueda (hoy son listas simples). Con 50 clientes y 190 proveedores conviene un buscador.
- Creación de nuevos clientes, ejecutivos, proveedores y categorías desde el formulario. Hoy solo se pueden elegir los existentes.
- Observaciones por línea.

## Pruebas

- Validación de formulario y mapeo a la base (pruebas unitarias): PASS.
- Escritura, reglas de estado y permisos en base de prueba: PASS.
- Crear una cotización con varias líneas en el navegador: **NOT TESTED**.
