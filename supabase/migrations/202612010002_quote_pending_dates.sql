-- Fechas pendientes: cotizaciones históricas sin fecha de ejecución en el Excel.
-- Se aceptan con fecha nula y se identifican como "Fecha pendiente" (execution_date is null).
-- La aplicación sigue exigiendo fechas al crear o editar; la base solo lo permite para el histórico.

alter table public.quotes alter column execution_date drop not null;
alter table public.quotes alter column quote_date drop not null;

-- Un registro sin fecha no puede quedar Facturado: facturar exige una fecha de ejecución real.
alter table public.quotes drop constraint if exists quotes_facturada_fecha_check;
alter table public.quotes add constraint quotes_facturada_fecha_check check (
  status <> 'Facturada' or execution_date is not null
);

create index if not exists quotes_pending_date_idx on public.quotes (organization_id) where execution_date is null;
