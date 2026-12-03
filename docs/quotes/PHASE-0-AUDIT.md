# Fase 0 — Auditoría del módulo de cotizaciones

Fecha: 2026-11-24. Alcance: solo lectura. No se modificó código en esta fase.

## 1. Origen actual de los datos

| Fuente                                                                          | Estado               | Detalle                                                                                                                                                               |
| ------------------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tarifario demo (`src/components/workspace/pricing-quotes.tsx`, `workspace.tsx`) | Solo demo            | Guardado en `sessionStorage`, nunca en base. Quitado del menú en esta sesión.                                                                                         |
| Tablas `quotes` y `quote_lines`                                                 | Creadas por nosotros | Migraciones `202611240001`, `202611250001`, `202611260001`. Su aplicación en Supabase la confirmó el usuario; los datos actuales son 0 cotizaciones.                  |
| Histórico Excel                                                                 | No cargado           | `Copia de TODAS las cotizaciones de ejecutados.xlsx`. Simulación: 457 cotizaciones y 3 066 líneas listas; 95 grupos rechazados. Carga real pendiente de autorización. |

Conclusión: la base de datos es la fuente de verdad. El Excel solo aparece como origen de migración.

## 2. Rutas y endpoints

No existe API REST. Todo usa componentes de servidor, acciones de servidor y funciones SQL.

| Ruta                  | Tipo               | Notas                                                       |
| --------------------- | ------------------ | ----------------------------------------------------------- |
| `/quotes`             | Página de servidor | Lista con filtros en la URL, orden y paginación (25 fijos). |
| `/quotes/new`         | Página             | Formulario de alta.                                         |
| `/quotes/[code]`      | Página             | Detalle, líneas por categoría, alertas, bitácora.           |
| `/quotes/[code]/edit` | Página             | Edición si la cotización no está Facturada ni Anulada.      |
| `/quotes/dashboard`   | Página             | Agregados.                                                  |
| `/quotes/export`      | Route handler GET  | CSV con encabezado y detalle.                               |
| `/workspace/pricing`  | Redirección        | Lleva a `/quotes`.                                          |

Acciones y funciones:

- `saveQuoteAction` → `quote_save(jsonb)`: crear o editar con líneas, transaccional.
- `cancelQuoteAction` → `quote_cancel(uuid, text, text)`: anular con motivo.
- `quote_import_historical(jsonb)`: solo `service_role`.
- `get_effective_permissions` (existente) decide el acceso con `AUTH_PROVIDER=supabase`.

## 3. Estados

Hay dos conjuntos distintos. **Esta decisión está pendiente.**

| Origen                              | Estados                                                    | Persistencia       |
| ----------------------------------- | ---------------------------------------------------------- | ------------------ |
| Tarifario demo original             | `draft`, `sent`, `accepted`, `rejected`                    | Nunca persistido   |
| Spec de cotizaciones (implementado) | Borrador, Enviada, Aprobada, Ejecutada, Facturada, Anulada | En `quotes.status` |

El prompt pide conservar los estados existentes. Ninguno de los dos conjuntos está en base de datos, excepto el de la spec. Hay que decidir si se mantienen los seis estados en español (y se descartan los del demo) o se mapean.

Transiciones implementadas en la base: Ejecutada exige costo y proveedor en líneas con valor; Facturada exige número de factura; Anulada exige motivo; Facturada y Anulada bloquean cambios. Esto no tiene historial de estados aparte de la bitácora general.

## 4. Permisos

| Permiso                | Owner | Otros roles | Aplicación                                          |
| ---------------------- | ----- | ----------- | --------------------------------------------------- |
| `view_quotes`          | Sí    | No          | RLS de lectura y página                             |
| `manage_quotes`        | Sí    | No          | RLS de escritura y `quote_save`                     |
| `approve_quote_margin` | Sí    | No          | Definido, **no se aplica en ninguna regla todavía** |

La matriz final por rol sigue pendiente. El prompt pide validar costos y utilidades por permiso; hoy los costos se muestran a quien tenga `view_quotes`.

## 5. Modelo de datos actual frente al prompt

El prompt propone `quotations`, `quotation_items`, `quotation_imports`, `quotation_status_history` y `quotation_audit`. El repo ya tiene `quotes`, `quote_lines`, `quote_audit`, `quote_clients`, `quote_executives`, `quote_suppliers` y `quote_categories`. Según el prompt, se adapta al esquema existente y no se duplican entidades. Equivalencias:

| Prompt                   | Existente                                                            |
| ------------------------ | -------------------------------------------------------------------- |
| quotations               | quotes                                                               |
| quotation_items          | quote_lines                                                          |
| quotation_audit          | quote_audit (ya existe)                                              |
| quotation_status_history | No existe; el estado queda en la bitácora de campos                  |
| quotation_imports        | **No existe**: sin hash, usuario, conteos ni errores por importación |

Faltan en la base: registro de importaciones con hash SHA-256, detección de un archivo ya cargado, y estrategia explícita para códigos duplicados.

## 6. Campos

- Encabezado: código, cliente, ejecutivo, nombre del evento, fecha de cotización, fecha de ejecución, estado, factura, motivo de anulación, observaciones, cliente interno (automático).
- Línea: categoría, proveedor, descripción, días, cantidad, valor unitario, costo unitario, cortesía, motivo, aprobador. Importes generados: valor total, costo total, utilidad y margen.
- Histórico no mapeado: el archivo tiene una columna sin encabezado (G) y una columna `Detalle` que trae categoría o descripción según la fila. Se ignora la G y se reporta. Las columnas de ejecutivo y cliente vienen como texto.

Campos del prompt que no existen: "Porcentaje de utilidad unitaria" (se calcula), "Utilidad unitaria" (no se guarda), "Descripción" separada de "Detalle" (en el histórico hay ambas).

## 7. Búsqueda, filtros y resultados

Existente: filtros por código, texto de líneas, cliente, ejecutivo, estado, fechas, mes, categoría, proveedor, rango de venta, margen, calidad, alertas, cobertura de costo, cortesías, interno. Totales y exportación CSV.

Faltante frente al prompt:

- Búsqueda con debounce (el formulario se envía con el botón).
- Filas expandibles con ítems (hoy hay un detalle aparte).
- Paginación de 10, 25, 50 y 100.
- Acción "Duplicar".
- Indicadores de la portada: se muestran cifras calculadas de la página, no conteos de la base por separado.
- Exportación a Excel (hoy solo CSV).

## 8. Importación

Existente: no hay pantalla de importación. Hay un importador en Python (`scripts/import-quotes.py`) con modo simulación y carga por lotes, y una función SQL transaccional. Hay también un importador TypeScript (`src/lib/quotes/import.ts`) para CSV normalizado, sin uso en la interfaz.

Faltante: `/quotes/import`, carga de archivos en la interfaz, mapeo manual de columnas, vista previa con ejemplos, informe descargable, detección de duplicados entre importaciones.

## 9. Componentes y tema reutilizables

- `WorkspaceShell`, `Dialog`, `EmptyState`, `Icon` (`src/components/workspace/`).
- Sistema de temas existente: `src/components/theme/theme-toggle.tsx` y tokens en el layout raíz (commit `0b76db8`).
- Estilos propios de cotizaciones en `src/app/quotes/quotes.css`, con variables `--ink`, `--line`, `--surface` y modo oscuro por `prefers-color-scheme` y `data-theme`. Hay que unificarlos con los tokens globales de la fase de diseño.
- La paleta del prompt (#145CFF, #3285FF, etc.) no está comparada todavía con los tokens del repo.

## 10. Histórico del Excel (verificado)

- 3 591 filas con contenido; 870 filas vacías.
- 552 códigos distintos en el archivo; 457 cotizaciones quedan listas tras las reglas.
- 50 clientes, 8 ejecutivos (uno con valor sospechoso `PERU`), 190 proveedores normalizados, 15 categorías estándar.
- Fechas: 2026 y 2025. 528 filas sin fecha, de las cuales 92 grupos completos quedan sin fecha de ejecución.
- 1 grupo con cantidades de dinero en la columna `Cant` (cotización 811-26, 19 filas): se rechaza.
- 57 líneas con costo unitario mayor a 1,5 veces la venta, probablemente costo total capturado como unitario. Se conservan como alerta crítica.
- Códigos: consecutivo por año; 2026 llega hasta 1 078.

## 11. Riesgos y decisiones pendientes

1. **Estados**: elegir entre los seis de la spec o los del demo. (Bloquea Fase 5.)
2. **Carga del histórico a la base remota**: la base aparece como PRODUCTION. Requiere autorización explícita y la clave de servicio local. (Bloquea Fase 3.)
3. **Costo y utilidad históricos**: la utilidad total del histórico queda dominada por las 57 líneas sospechosas. Decidir si se conservan así, se corrigen en el archivo o se marcan.
4. **Grupo 811-26**: corregir el archivo fuente o aceptar el rechazo.
5. **Numeración**: confirmar consecutivo por año (actual).
6. **Nombre del evento y fecha de cotización**: no existen en el Excel; el sistema usa placeholders. Confirmar si se completan después.
7. **Permisos por rol**: definir la matriz antes de aplicar `approve_quote_margin` y de exponer costos.
8. **Eliminación**: el prompt no la pide; el sistema solo anula con motivo y permite quitar líneas en Borrador.

## 12. Próximas fases propuestas

Antes de la Fase 1 se necesitan las decisiones 1, 2 y 7. Las fases 1, 2 y 4 se pueden empezar ya sin cargar datos. La fase 3 queda bloqueada hasta autorizar la carga.
