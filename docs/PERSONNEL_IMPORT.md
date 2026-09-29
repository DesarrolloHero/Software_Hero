# Importación de personal HERO y NIMBO

## Arquitectura

`HERO` y `NIMBO` son dos organizaciones lógicas aisladas dentro del mismo proyecto Supabase. Cada
registro se relaciona con una sola `organization_id`; RLS impide que una organización consulte la
otra. Las identidades de acceso permanecen separadas de los registros laborales.

## Seguridad

- El Excel original nunca se copia al repositorio ni se confirma en Git.
- `SUPABASE_SECRET_KEY` es exclusivamente de servidor y nunca utiliza el prefijo `NEXT_PUBLIC_`.
- El importador no imprime nombres, documentos, salarios, direcciones, teléfonos ni correos.
- Operator puede consultar únicamente el directorio no sensible.
- Solo owner recibe `view_personnel_sensitive` y `manage_personnel`.
- Toda consulta requiere usuario y membresía activos, AAL2 y organización autorizada.

## Preparación

1. Aplicar `supabase/migrations/202609280001_personnel.sql` en el proyecto de pruebas.
2. Agregar a `.env.local`, sin compartir sus valores:

   ```dotenv
   SUPABASE_SECRET_KEY=
   PERSONNEL_WORKBOOK_PATH=/ruta/privada/BASE DE DATOS PERSONAL ACTIVO 2026.xlsx
   ```

3. Validar el archivo sin modificar Supabase:

   ```bash
   npm run import:personnel:check
   ```

4. Ejecutar la importación controlada:

   ```bash
   npm run import:personnel
   ```

La carga es idempotente por organización y documento. Una nueva ejecución actualiza los registros
existentes y no crea duplicados.

## Resultado esperado del archivo recibido

- HERO: 12 registros.
- NIMBO: 10 registros.
- Total: 22 registros.
- Documentos duplicados: 0.
- Correos duplicados: 0.
- Una fecha de nacimiento incompleta queda en `NULL`; no se infiere un año inexistente.

## Gobierno del contrato

La extensión agrega `view_personnel`, `manage_personnel` y `view_personnel_sensitive`. La aprobación
de Santiago está registrada en el borrador; Nicolás debe aprobar la misma versión antes de declarar
cerrada la ampliación del contrato.
