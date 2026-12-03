# Fase 5 — Estados y edición

## Estado actual

**BLOQUEADA** por una decisión pendiente: cuál conjunto de estados se conserva.

- Estados implementados en base: Borrador, Enviada, Aprobada, Ejecutada, Facturada, Anulada.
- Estados del tarifario original (nunca guardados en base): draft, sent, accepted, rejected.
- El histórico entra completo como Ejecutada, así que no hay estados que convertir.

## Ya funciona

- Facturada y Anulada bloquean cambios en la base y en la interfaz.
- Ejecutar exige costo y proveedor en líneas con valor (control diferido al confirmar).
- Facturar exige número de factura; anular exige motivo.
- La bitácora registra cada cambio de campo con valor anterior y nuevo, incluidas las líneas quitadas.

## Pendiente

- Historial de cambios de estado separado (la spec lo pide; hoy está dentro de la bitácora general).
- Transiciones permitidas entre estados (hoy cualquier estado puede pasar a otro, salvo las reglas anteriores).
- Aplicación de `approve_quote_margin`: definido, sin uso todavía.

## Pruebas

- Transiciones y bloqueos en base de prueba: PASS.
- Permisos por rol: NOT TESTED (solo existe el rol owner con permisos de cotizaciones).
