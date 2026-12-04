import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { isEditable, QUOTE_STATUSES } from "@/lib/quotes/model";
import { PAGE_SIZES, parseListParams, toQueryString, type RawParams } from "@/lib/quotes/params";
import { applyFilters, paginate, sortRows, totalsOf } from "@/lib/quotes/query";
import { lineTotals } from "@/lib/quotes/model";
import { requireQuoteContext } from "@/server/quotes/service";
import { alertTone, formatMoney, formatPct, qualityTone } from "./format";
import { SearchForm } from "./search-form";
import { Fragment } from "react";
import { Icon } from "@/components/workspace/ui";
import { QuoteFilterTabs } from "./filter-tabs";
import { MultiSelect } from "./multi-select";
import "./quotes.css";

const ALERT_LABELS: Record<string, string> = {
  margen_negativo: "Margen negativo",
  costo_excesivo: "Costo > 1,5 × venta",
  costo_sin_venta: "Costo con valor $0",
  margen_alto: "Margen > 80 %",
  linea_grande_sin_costo: "Línea grande sin costo",
  costo_sin_proveedor: "Costo sin proveedor",
  linea_duplicada: "Línea duplicada",
  margen_bajo: "Margen bajo",
  cliente_interno: "Cliente interno",
  fecha_pendiente: "Fecha pendiente",
  sin_factura_vencida: "Sin factura > 30 días",
  fecha_futura: "Fecha futura",
};

const COLUMNS = [
  { key: "codigo", label: "Código" },
  { key: "clienteNombre", label: "Cliente", sortable: false },
  { key: "ejecutivoNombre", label: "Ejecutivo", sortable: false },
  { key: "fechaEjecucion", label: "Ejecución" },
  { key: "estado", label: "Estado" },
  { key: "numLineas", label: "Líneas" },
  { key: "venta", label: "Venta" },
  { key: "costo", label: "Costo" },
  { key: "utilidad", label: "Utilidad" },
  { key: "margen", label: "Margen" },
  { key: "pctVentaConCosto", label: "% venta con costo" },
  { key: "calidad", label: "Calidad" },
  { key: "alerts", label: "Alertas" },
  { key: "acciones", label: "Acciones", sortable: false },
] as const;

export default async function QuotesPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const raw = await searchParams;
  const ctx = await requireQuoteContext();
  const state = parseListParams(raw);
  const filtered = applyFilters(ctx.rows, state.filters);
  const sorted = sortRows(filtered, state.sort, state.dir);
  const page = paginate(sorted, state.page, state.pageSize);
  const from = page.total === 0 ? 0 : (page.page - 1) * state.pageSize + 1;
  const to = Math.min(page.total, page.page * state.pageSize);
  const canManage = ctx.effective.permissions.includes("manage_quotes");
  const lineasPorCodigo = new Map(ctx.quotes.map((q) => [q.codigo, q.lines]));
  const quotesByCode = new Map(ctx.quotes.map((quote) => [quote.codigo, quote]));
  const categoryName = new Map(ctx.catalogs.categories.map((c) => [c.id, c.name]));
  const supplierName = new Map(ctx.catalogs.suppliers.map((c) => [c.id, c.name]));
  const indicadores = {
    cotizaciones: ctx.rows.length,
    items: ctx.rows.reduce((sum, r) => sum + r.numLineas, 0),
    clientes: new Set(ctx.rows.map((r) => r.clienteId)).size,
    ejecutivos: new Set(ctx.rows.map((r) => r.ejecutivoId)).size,
  };
  const totals = totalsOf(filtered);
  const exportQuery = toQueryString(raw, {});
  const selected = (name: string) => ([] as string[]).concat(raw[name] ?? []);

  const clientOptions = ctx.catalogs.clients.map((c) => ({ value: c.id, label: c.name }));
  const execOptions = ctx.catalogs.executives.map((e) => ({ value: e.id, label: e.name }));
  const supplierOptions = ctx.catalogs.suppliers.map((s) => ({ value: s.id, label: s.name }));
  const categoryOptions = ctx.catalogs.categories.map((c) => ({ value: c.id, label: c.name }));
  const filterChips: { key: string; name: string; value: string; label: string }[] = [];
  const addChip = (name: string, label: string, value: string) =>
    filterChips.push({ key: `${name}:${value}`, name, value, label });
  const addListChips = (
    name: string,
    label: string,
    options: { value: string; label: string }[],
  ) => {
    const labels = new Map(options.map((option) => [option.value, option.label]));
    for (const value of ([] as string[]).concat(raw[name] ?? [])) {
      addChip(name, `${label}: ${labels.get(value) ?? value}`, value);
    }
  };
  if (raw.q) addChip("q", `Código: ${raw.q}`, String(raw.q));
  addListChips("cliente", "Cliente", clientOptions);
  addListChips("ejecutivo", "Ejecutivo", execOptions);
  addListChips("proveedor", "Proveedor", supplierOptions);
  addListChips("categoria", "Categoría", categoryOptions);
  addListChips(
    "estado",
    "Estado",
    QUOTE_STATUSES.map((value) => ({ value, label: value })),
  );
  addListChips(
    "calidad",
    "Calidad",
    ["OK", "Revisar", "Revisar - crítico"].map((value) => ({ value, label: value })),
  );
  addListChips(
    "alerta",
    "Alerta",
    Object.entries(ALERT_LABELS).map(([value, label]) => ({ value, label })),
  );
  for (const [name, label] of [
    ["desde", "Desde"],
    ["hasta", "Hasta"],
    ["mes", "Mes"],
    ["ventaMin", "Venta mín."],
    ["ventaMax", "Venta máx."],
    ["costoMin", "Costo mín."],
    ["costoMax", "Costo máx."],
    ["utilidadMin", "Utilidad mín."],
    ["utilidadMax", "Utilidad máx."],
    ["margenMin", "Margen mín."],
    ["margenMax", "Margen máx."],
    ["texto", "Texto"],
  ]) {
    const value = raw[name];
    if (value) addChip(name, `${label}: ${value}`, String(value));
  }
  for (const [name, label, value] of [
    ["margen", "Margen", raw.margen],
    ["costo", "Cobertura de costo", raw.costo],
    ["interno", "Cliente interno", raw.interno],
    ["cortesias", "Cortesías", raw.cortesias],
  ] as const) {
    if (value) addChip(name, `${label}: ${value}`, String(value));
  }
  const removeFilterHref = (name: string, value: string) => {
    const nextRaw = { ...raw };
    const remaining = ([] as string[]).concat(raw[name] ?? []).filter((item) => item !== value);
    nextRaw[name] = remaining.length ? remaining : undefined;
    const query = toQueryString(nextRaw, { pagina: undefined });
    return `/quotes${query ? `?${query}` : ""}`;
  };
  const commercialFilters = [
    "estado",
    "calidad",
    "alerta",
    "ventaMin",
    "ventaMax",
    "costoMin",
    "costoMax",
    "utilidadMin",
    "utilidadMax",
    "margen",
    "margenMin",
    "margenMax",
    "costo",
  ];
  const advancedFilters = ["texto", "mes", "interno", "cortesias"];
  const defaultFilterTab = commercialFilters.some((name) => raw[name])
    ? "commercial"
    : advancedFilters.some((name) => raw[name])
      ? "advanced"
      : "general";

  return (
    <WorkspaceShell
      module="pricing"
      name={ctx.identity.user.displayName}
      roleLabel={roleLabels[ctx.effective.role]}
      permissions={ctx.effective.permissions}
      organizationName={ctx.organizationName}
    >
      <div className="quotes-page">
        <header className="quotes-header">
          <div className="quotes-title-block">
            <span className="quotes-title-icon">
              <Icon name="receipt" size={30} />
            </span>
            <div>
              <p className="quotes-eyebrow">OPERACIÓN / COTIZACIONES</p>
              <h1>Cotizaciones</h1>
              <p>Gestiona y da seguimiento a las cotizaciones comerciales de la agencia.</p>
            </div>
          </div>
          <nav className="quotes-actions">
            <Link
              className={`quotes-btn quotes-btn-secondary${raw.revision === "si" ? " quotes-btn-active" : ""}`}
              href="/quotes?revision=si"
              aria-current={raw.revision === "si" ? "page" : undefined}
            >
              En revisión ({ctx.rows.filter((r) => r.enRevision).length})
            </Link>
            <a
              className="quotes-btn quotes-btn-secondary"
              href={`/quotes/export${exportQuery ? `?${exportQuery}` : ""}`}
            >
              <Icon name="download" size={17} /> Exportar CSV <span aria-hidden="true">⌄</span>
            </a>
            {ctx.effective.permissions.includes("manage_quotes") ? (
              <>
                <Link className="quotes-btn quotes-btn-secondary" href="/quotes/import">
                  <Icon name="file" size={17} /> Importar Excel
                </Link>
                <Link className="quotes-btn quotes-btn-primary" href="/quotes/new">
                  <Icon name="plus" size={18} /> Nueva cotización
                </Link>
              </>
            ) : null}
          </nav>
        </header>

        <section className="quotes-totals quotes-overview" aria-label="Indicadores de la base">
          <Stat
            icon="receipt"
            label="Cotizaciones únicas"
            value={String(indicadores.cotizaciones)}
            accent
          />
          <Stat
            icon="layers"
            label="Ítems (filas)"
            value={indicadores.items.toLocaleString("es-CO")}
          />
          <Stat icon="users" label="Clientes" value={String(indicadores.clientes)} />
          <Stat icon="briefcase" label="Ejecutivos" value={String(indicadores.ejecutivos)} />
        </section>

        <details className="quotes-search-panel" open>
          <summary className="quotes-search-heading">
            <span className="quotes-search-icon">
              <Icon name="filter" size={20} />
            </span>
            <span className="quotes-search-title">
              <strong>Filtros de búsqueda</strong>
              <small>Encuentra cotizaciones por código, cliente, ejecutivo y más.</small>
            </span>
            <span className="quotes-filter-count">
              {filterChips.length} {filterChips.length === 1 ? "filtro activo" : "filtros activos"}
            </span>
            <span className="quotes-chevron" aria-hidden="true">
              ⌃
            </span>
          </summary>
          <SearchForm className="quotes-filters">
            <QuoteFilterTabs
              key={defaultFilterTab}
              defaultActive={defaultFilterTab}
              tabs={[
                {
                  id: "general",
                  label: "Generales",
                  icon: "☷",
                  content: (
                    <div className="quotes-filter-grid quotes-filter-general">
                      <label>
                        Código
                        <span className="quotes-input-icon">
                          <Icon name="search" size={17} />
                          <input name="q" defaultValue={raw.q as string} placeholder="Ej. 812-26" />
                        </span>
                      </label>
                      <MultiSelect
                        name="cliente"
                        label="Cliente"
                        options={clientOptions}
                        selected={selected("cliente")}
                        placeholder="Buscar cliente…"
                      />
                      <MultiSelect
                        name="ejecutivo"
                        label="Ejecutivo"
                        options={execOptions}
                        selected={selected("ejecutivo")}
                        placeholder="Todos los ejecutivos"
                      />
                      <MultiSelect
                        name="proveedor"
                        label="Proveedor"
                        options={supplierOptions}
                        selected={selected("proveedor")}
                        placeholder="Todos los proveedores"
                      />
                      <MultiSelect
                        name="categoria"
                        label="Categoría"
                        options={categoryOptions}
                        selected={selected("categoria")}
                        placeholder="Todas las categorías"
                      />
                      <fieldset className="quotes-range">
                        <legend>Fecha de ejecución</legend>
                        <input
                          type="date"
                          name="desde"
                          aria-label="Desde"
                          defaultValue={raw.desde as string}
                        />
                        <span aria-hidden="true">→</span>
                        <input
                          type="date"
                          name="hasta"
                          aria-label="Hasta"
                          defaultValue={raw.hasta as string}
                        />
                      </fieldset>
                    </div>
                  ),
                },
                {
                  id: "commercial",
                  label: "Comerciales",
                  icon: "▤",
                  content: (
                    <div className="quotes-filter-grid quotes-filter-commercial">
                      <MultiSelect
                        name="estado"
                        label="Estado"
                        options={QUOTE_STATUSES.map((st) => ({ value: st, label: st }))}
                        selected={selected("estado")}
                        placeholder="Todos los estados"
                      />
                      <MultiSelect
                        name="calidad"
                        label="Calidad"
                        options={["OK", "Revisar", "Revisar - crítico"].map((q) => ({
                          value: q,
                          label: q,
                        }))}
                        selected={selected("calidad")}
                        placeholder="Todas las calidades"
                      />
                      <MultiSelect
                        name="alerta"
                        label="Alertas"
                        options={Object.entries(ALERT_LABELS).map(([value, label]) => ({
                          value,
                          label,
                        }))}
                        selected={selected("alerta")}
                        placeholder="Todas las alertas"
                      />
                      <Range
                        label="Rango de venta"
                        minName="ventaMin"
                        maxName="ventaMax"
                        raw={raw}
                        minPlaceholder="Valor mínimo"
                        maxPlaceholder="Valor máximo"
                      />
                      <Range
                        label="Rango de costo"
                        minName="costoMin"
                        maxName="costoMax"
                        raw={raw}
                        minPlaceholder="Costo mínimo"
                        maxPlaceholder="Costo máximo"
                      />
                      <Range
                        label="Rango de utilidad"
                        minName="utilidadMin"
                        maxName="utilidadMax"
                        raw={raw}
                        minPlaceholder="Utilidad mínima"
                        maxPlaceholder="Utilidad máxima"
                        allowNegative
                      />
                      <label>
                        Margen
                        <select name="margen" defaultValue={(raw.margen as string) ?? ""}>
                          <option value="">Cualquier margen</option>
                          <option value="negativo">Margen negativo</option>
                          <option value="menor25">Menor a 25 %</option>
                          <option value="mayor80">Mayor a 80 %</option>
                        </select>
                      </label>
                      <Range
                        label="Rango de margen (%)"
                        minName="margenMin"
                        maxName="margenMax"
                        raw={raw}
                        minPlaceholder="Mínimo %"
                        maxPlaceholder="Máximo %"
                        allowNegative
                      />
                      <label>
                        Cobertura de costo
                        <select name="costo" defaultValue={(raw.costo as string) ?? ""}>
                          <option value="">Todas</option>
                          <option value="con">Con costo</option>
                          <option value="parcial">Costo parcial</option>
                          <option value="sin">Sin costo</option>
                        </select>
                      </label>
                    </div>
                  ),
                },
                {
                  id: "advanced",
                  label: "Avanzados",
                  icon: "⚙",
                  content: (
                    <div className="quotes-filter-grid quotes-filter-advanced">
                      <label>
                        Texto en líneas
                        <input
                          name="texto"
                          defaultValue={raw.texto as string}
                          placeholder="Buscar en la descripción…"
                        />
                      </label>
                      <label>
                        Mes de ejecución
                        <input type="month" name="mes" defaultValue={raw.mes as string} />
                      </label>
                      <label>
                        Cliente interno HERO
                        <select name="interno" defaultValue={(raw.interno as string) ?? ""}>
                          <option value="">Todos</option>
                          <option value="si">Solo internos</option>
                          <option value="no">Excluir internos</option>
                        </select>
                      </label>
                      <label>
                        En revisión
                        <select name="revision" defaultValue={(raw.revision as string) ?? ""}>
                          <option value="">Todas</option>
                          <option value="si">Solo en revisión</option>
                          <option value="no">Excluir en revisión</option>
                        </select>
                      </label>
                      <label className="quotes-check">
                        <input
                          type="checkbox"
                          name="cortesias"
                          value="si"
                          defaultChecked={raw.cortesias === "si"}
                        />{" "}
                        Con cortesías
                      </label>
                    </div>
                  ),
                },
              ]}
            />

            {filterChips.length ? (
              <div className="quotes-active-filters">
                <strong>Filtros activos:</strong>
                <div>
                  {filterChips.map((chip) => (
                    <Link
                      key={chip.key}
                      href={removeFilterHref(chip.name, chip.value)}
                      className="quotes-filter-chip"
                    >
                      {chip.label}
                      <span aria-hidden="true">×</span>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="quotes-filter-actions">
              <label>
                Filas por página
                <select name="tamano" defaultValue={String(state.pageSize)}>
                  {PAGE_SIZES.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <Link href="/quotes" className="quotes-btn quotes-btn-secondary">
                Limpiar
              </Link>
              <button type="submit" className="quotes-btn quotes-btn-primary">
                <Icon name="search" size={17} /> Buscar
              </button>
            </div>
          </SearchForm>
        </details>

        <section className="quotes-totals quotes-financial" aria-label="Totales del resultado">
          <Stat icon="chart" label="Cotizaciones" value={String(totals.count)} />
          <Stat icon="coins" label="Venta" value={formatMoney(totals.venta)} />
          <Stat icon="layers" label="Costo" value={formatMoney(totals.costo)} />
          <Stat icon="trend" label="Utilidad" value={formatMoney(totals.utilidad)} />
          <Stat icon="percent" label="Margen ponderado" value={formatPct(totals.margen)} />
        </section>

        <div className="quotes-table-wrap quotes-table-card">
          <table className="quotes-table">
            <thead>
              <tr>
                {COLUMNS.map((col) => {
                  const sortable = !("sortable" in col) || col.sortable !== false;
                  if (!sortable) return <th key={col.key}>{col.label}</th>;
                  const active = state.sort === col.key;
                  const nextDir = active && state.dir === "desc" ? "asc" : "desc";
                  return (
                    <th
                      key={col.key}
                      aria-sort={
                        active ? (state.dir === "asc" ? "ascending" : "descending") : undefined
                      }
                    >
                      <Link
                        href={`/quotes?${toQueryString(raw, { orden: col.key, dir: nextDir, pagina: undefined })}`}
                      >
                        {col.label}
                        {active ? (state.dir === "asc" ? " ▲" : " ▼") : ""}
                      </Link>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {page.items.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="quotes-empty">
                    <span className="quotes-empty-icon">
                      <Icon name="box" size={38} />
                    </span>
                    <strong>
                      {ctx.rows.length === 0
                        ? "Aún no hay cotizaciones"
                        : "Sin cotizaciones para estos filtros"}
                    </strong>
                    <small>
                      {ctx.rows.length === 0
                        ? "Crea la primera cotización para empezar a consultar tus resultados."
                        : "Ajusta los criterios de búsqueda o crea una nueva cotización."}
                    </small>
                    <div className="quotes-empty-actions">
                      {canManage ? (
                        <Link href="/quotes/new" className="quotes-btn quotes-btn-primary">
                          <Icon name="plus" size={16} /> Nueva cotización
                        </Link>
                      ) : null}
                      {filterChips.length ? (
                        <Link href="/quotes" className="quotes-btn quotes-btn-secondary">
                          Limpiar filtros
                        </Link>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ) : (
                page.items.map((r) => {
                  const lines = lineasPorCodigo.get(r.codigo) ?? [];
                  const quote = quotesByCode.get(r.codigo);
                  return (
                    <Fragment key={r.codigo}>
                      <tr className="quotes-data-row">
                        <td data-label="Código">
                          <Link href={`/quotes/${r.codigo}`}>{r.codigo}</Link>
                          {r.enRevision ? (
                            <span className="quotes-badge review">En revisión</span>
                          ) : null}
                        </td>
                        <td data-label="Cliente">{r.clienteNombre}</td>
                        <td data-label="Ejecutivo">{r.ejecutivoNombre}</td>
                        <td data-label="Ejecución">{r.fechaEjecucion ?? "Pendiente"}</td>
                        <td data-label="Estado">
                          <span
                            className={`quotes-status quotes-status-${r.estado.toLocaleLowerCase("es").replaceAll(" ", "-")}`}
                          >
                            {r.estado}
                          </span>
                        </td>
                        <td className="num" data-label="Líneas">
                          {r.numLineas}
                        </td>
                        <td className="num" data-label="Venta">
                          {formatMoney(r.venta)}
                        </td>
                        <td className="num" data-label="Costo">
                          {formatMoney(r.costo)}
                        </td>
                        <td className="num" data-label="Utilidad">
                          {formatMoney(r.utilidad)}
                        </td>
                        <td className="num" data-label="Margen">
                          {formatPct(r.margen)}
                        </td>
                        <td className="num" data-label="% venta con costo">
                          {formatPct(r.pctVentaConCosto)}
                        </td>
                        <td data-label="Calidad">
                          <span className={`quotes-badge ${qualityTone(r.calidad)}`}>
                            {r.calidad}
                          </span>
                        </td>
                        <td
                          className="num"
                          data-label="Alertas"
                          title={r.alerts.map((a) => ALERT_LABELS[a.type] ?? a.type).join(", ")}
                        >
                          <span
                            className={`quotes-badge ${alertTone(r.alerts[0]?.severity ?? "info")}`}
                          >
                            {r.alerts.length}
                          </span>
                        </td>
                        <td className="quotes-row-actions" data-label="Acciones">
                          <div className="quotes-action-buttons">
                            <Link
                              className="quotes-action-link quotes-action-view"
                              href={`/quotes/${r.codigo}`}
                            >
                              Ver
                            </Link>
                            {canManage ? (
                              <>
                                {quote && isEditable(quote) ? (
                                  <Link
                                    className="quotes-action-link quotes-action-edit"
                                    href={`/quotes/${r.codigo}/edit`}
                                  >
                                    Editar
                                  </Link>
                                ) : null}
                                <Link
                                  className="quotes-action-link quotes-action-duplicate"
                                  href={`/quotes/new?from=${r.codigo}`}
                                >
                                  Duplicar
                                </Link>
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                      <tr className="quotes-items-row">
                        <td colSpan={COLUMNS.length}>
                          <details>
                            <summary>
                              {lines.length} {lines.length === 1 ? "ítem" : "ítems"}
                            </summary>
                            <div className="quotes-table-wrap">
                              <table className="quotes-table quotes-items-table">
                                <thead>
                                  <tr>
                                    <th>Detalle</th>
                                    <th>Descripción</th>
                                    <th>Días</th>
                                    <th>Cant.</th>
                                    <th>Valor unit.</th>
                                    <th>Valor total</th>
                                    <th>Proveedor</th>
                                    <th>Costo unit.</th>
                                    <th>Costo total</th>
                                    <th>Utilidad</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {lines.map((l) => {
                                    const t = lineTotals(l);
                                    return (
                                      <tr key={l.id}>
                                        <td>
                                          {l.categoriaId
                                            ? (categoryName.get(l.categoriaId) ?? "—")
                                            : "—"}
                                        </td>
                                        <td>{l.descripcion}</td>
                                        <td className="num">{l.dias}</td>
                                        <td className="num">{l.cantidad}</td>
                                        <td className="num">{formatMoney(l.valorUnitario)}</td>
                                        <td className="num">{formatMoney(t.valor)}</td>
                                        <td>
                                          {l.proveedorId
                                            ? (supplierName.get(l.proveedorId) ?? "—")
                                            : "—"}
                                        </td>
                                        <td className="num">{formatMoney(l.costoUnitario)}</td>
                                        <td className="num">{formatMoney(t.costo)}</td>
                                        <td className="num">{formatMoney(t.utilidad)}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </details>
                        </td>
                      </tr>
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <nav className="quotes-pager" aria-label="Paginación">
          <span>
            Mostrando {from} – {to} de {page.total} cotizaciones
          </span>
          <div className="quotes-pages">
            {page.page > 1 ? (
              <Link
                href={`/quotes?${toQueryString(raw, { pagina: String(page.page - 1) })}`}
                aria-label="Página anterior"
              >
                ‹
              </Link>
            ) : (
              <span aria-hidden="true">‹</span>
            )}
            {Array.from({ length: page.pages }, (_, i) => i + 1)
              .filter((n) => Math.abs(n - page.page) <= 2 || n === 1 || n === page.pages)
              .map((n, idx, arr) => (
                <Fragment key={n}>
                  {idx > 0 && arr[idx - 1] !== n - 1 ? <span aria-hidden="true">…</span> : null}
                  <Link
                    href={`/quotes?${toQueryString(raw, { pagina: String(n) })}`}
                    aria-current={n === page.page ? "page" : undefined}
                    className={n === page.page ? "quotes-page-current" : undefined}
                  >
                    {n}
                  </Link>
                </Fragment>
              ))}
            {page.page < page.pages ? (
              <Link
                href={`/quotes?${toQueryString(raw, { pagina: String(page.page + 1) })}`}
                aria-label="Página siguiente"
              >
                ›
              </Link>
            ) : (
              <span aria-hidden="true">›</span>
            )}
          </div>
        </nav>
      </div>
    </WorkspaceShell>
  );
}

function Range({
  label,
  minName,
  maxName,
  raw,
  minPlaceholder,
  maxPlaceholder,
  allowNegative = false,
}: {
  label: string;
  minName: string;
  maxName: string;
  raw: RawParams;
  minPlaceholder: string;
  maxPlaceholder: string;
  allowNegative?: boolean;
}) {
  const isPercent = minName === "margenMin";
  const format = (value: string | string[] | undefined) => {
    const text = Array.isArray(value) ? value[0] : value;
    if (!isPercent || !text) return text;
    const n = Number(text);
    return Number.isFinite(n) ? String(n * 100) : text;
  };
  return (
    <fieldset className="quotes-range">
      <legend>{label}</legend>
      <input
        type="number"
        name={minName}
        aria-label={minPlaceholder}
        defaultValue={format(raw[minName])}
        placeholder={minPlaceholder}
        min={allowNegative ? undefined : 0}
      />
      <span aria-hidden="true">→</span>
      <input
        type="number"
        name={maxName}
        aria-label={maxPlaceholder}
        defaultValue={format(raw[maxName])}
        placeholder={maxPlaceholder}
        min={allowNegative ? undefined : 0}
      />
    </fieldset>
  );
}

function Stat({
  label,
  value,
  icon,
  accent = false,
}: {
  label: string;
  value: string;
  icon: string;
  accent?: boolean;
}) {
  return (
    <div className={`quotes-stat ${accent ? "is-accent" : ""}`}>
      <span className="quotes-stat-icon">
        <Icon name={icon} size={22} />
      </span>
      <div>
        <span className="quotes-stat-label">{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}
