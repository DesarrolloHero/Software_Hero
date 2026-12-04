-- Ejecutivo pendiente: cotizaciones históricas sin ejecutivo en el Excel.
-- Se aceptan con ejecutivo nulo y se identifican como "Ejecutivo pendiente" (executive_id is null).
-- La aplicación sigue exigiendo ejecutivo al crear o editar; la base solo lo permite para el histórico.

alter table public.quotes alter column executive_id drop not null;

-- Un registro sin ejecutivo no puede quedar facturado.
alter table public.quotes drop constraint if exists quotes_facturada_ejecutivo_check;
alter table public.quotes add constraint quotes_facturada_ejecutivo_check check (
  status <> 'Facturada' or executive_id is not null
);
