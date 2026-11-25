"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { lineTotals } from "@/lib/quotes/model";
import type { QuoteCatalogs } from "@/server/quotes/data";
import { saveQuoteAction } from "./actions";
import { formatMoney, formatPct } from "./format";

export type FormLine = {
  id: string | null;
  categoryId: string;
  supplierId: string;
  description: string;
  days: string;
  quantity: string;
  unitValue: string;
  unitCost: string;
  isCourtesy: boolean;
  courtesyReason: string;
  approvedBy: string;
};

export type FormInitial = {
  code: string | null;
  clientId: string;
  executiveId: string;
  eventName: string;
  quoteDate: string;
  executionDate: string;
  status: string;
  invoiceNumber: string;
  notes: string;
  lines: FormLine[];
};

const emptyLine = (): FormLine => ({
  id: null,
  categoryId: "",
  supplierId: "",
  description: "",
  days: "1",
  quantity: "1",
  unitValue: "",
  unitCost: "",
  isCourtesy: false,
  courtesyReason: "",
  approvedBy: "",
});

const num = (value: string) => (value.trim() === "" ? 0 : Number(value.replace(",", ".")));

export function QuoteForm({
  initial,
  catalogs,
}: {
  initial: FormInitial;
  catalogs: QuoteCatalogs;
}) {
  const router = useRouter();
  const isNew = initial.code === null;
  const [form, setForm] = useState<FormInitial>(initial);
  const [lines, setLines] = useState<FormLine[]>(
    initial.lines.length ? initial.lines : [emptyLine()],
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [confirmation, setConfirmation] = useState<string[] | null>(null);
  const [pending, setPending] = useState(false);
  // Una cotización ya enviada o aprobada solo se actualiza; los borradores pueden enviarse.
  const isDraft = isNew || initial.status === "Borrador";

  const set = <K extends keyof FormInitial>(key: K, value: FormInitial[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const setLine = (index: number, patch: Partial<FormLine>) =>
    setLines((items) => items.map((l, i) => (i === index ? { ...l, ...patch } : l)));

  const rows = lines.map((l) =>
    lineTotals({
      id: "x",
      descripcion: l.description,
      categoriaId: null,
      proveedorId: null,
      dias: num(l.days),
      cantidad: num(l.quantity),
      valorUnitario: num(l.unitValue),
      costoUnitario: num(l.unitCost),
      esCortesia: l.isCourtesy,
    }),
  );
  const venta = rows.reduce((s, t) => s + t.valor, 0);
  const costo = rows.reduce((s, t) => s + t.costo, 0);
  const utilidad = venta - costo;
  const margen = venta > 0 ? utilidad / venta : null;

  async function save(status: string, confirmDuplicates = false) {
    setPending(true);
    setErrors([]);
    const result = await saveQuoteAction({
      code: form.code,
      clientId: form.clientId,
      executiveId: form.executiveId,
      eventName: form.eventName,
      quoteDate: form.quoteDate,
      executionDate: form.executionDate,
      status,
      invoiceNumber: form.invoiceNumber || null,
      notes: form.notes || null,
      confirmDuplicates,
      lines: lines.map((l) => ({
        id: l.id,
        categoryId: l.categoryId || null,
        supplierId: l.supplierId || null,
        description: l.description,
        days: num(l.days),
        quantity: num(l.quantity),
        unitValue: num(l.unitValue),
        unitCost: num(l.unitCost),
        isCourtesy: l.isCourtesy,
        courtesyReason: l.courtesyReason || null,
        approvedBy: l.approvedBy || null,
      })),
    });
    setPending(false);
    if (result.ok) {
      router.push(`/quotes/${result.code}`);
      return;
    }
    setConfirmation(result.needsConfirmation ?? null);
    setErrors(result.errors);
  }

  return (
    <form
      className="quotes-form"
      onSubmit={(e) => {
        e.preventDefault();
        void save(form.status);
      }}
    >
      <section className="quotes-card" aria-labelledby="info-general">
        <h2 id="info-general">Información general</h2>
        <div className="quotes-form-grid">
          <label>
            Código único
            <input value={form.code ?? "Se asigna al guardar"} readOnly aria-readonly="true" />
          </label>
          <label>
            Cliente <span className="quotes-required">*</span>
            <select
              required
              value={form.clientId}
              onChange={(e) => set("clientId", e.target.value)}
            >
              <option value="">Selecciona</option>
              {catalogs.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ejecutivo <span className="quotes-required">*</span>
            <select
              required
              value={form.executiveId}
              onChange={(e) => set("executiveId", e.target.value)}
            >
              <option value="">Selecciona</option>
              {catalogs.executives.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label className="quotes-span-2">
            Nombre del evento <span className="quotes-required">*</span>
            <input
              required
              minLength={3}
              value={form.eventName}
              onChange={(e) => set("eventName", e.target.value)}
            />
          </label>
          <label>
            Fecha de cotización <span className="quotes-required">*</span>
            <input
              type="date"
              required
              value={form.quoteDate}
              onChange={(e) => set("quoteDate", e.target.value)}
            />
          </label>
          <label>
            Fecha de ejecución <span className="quotes-required">*</span>
            <input
              type="date"
              required
              value={form.executionDate}
              onChange={(e) => set("executionDate", e.target.value)}
            />
          </label>
          <label>
            Número de factura
            <input
              value={form.invoiceNumber}
              onChange={(e) => set("invoiceNumber", e.target.value)}
              placeholder="Obligatorio al facturar"
            />
          </label>
          <label className="quotes-span-3">
            Observaciones
            <textarea
              rows={2}
              maxLength={2000}
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Notas, alcances o condiciones comerciales…"
            />
          </label>
        </div>
      </section>

      <section className="quotes-card" aria-labelledby="items">
        <header className="quotes-card-header">
          <h2 id="items">Ítems de la cotización ({lines.length})</h2>
          <button
            type="button"
            className="quotes-secondary"
            onClick={() => setLines((items) => [...items, emptyLine()])}
          >
            + Agregar ítem
          </button>
        </header>
        <div className="quotes-table-wrap">
          <table className="quotes-table quotes-lines-form">
            <thead>
              <tr>
                <th>#</th>
                <th>Detalle</th>
                <th>Descripción</th>
                <th>Días</th>
                <th>Cant.</th>
                <th>Valor unit.</th>
                <th>Valor total</th>
                <th>Proveedor</th>
                <th>Costo unit.</th>
                <th>Utilidad</th>
                <th>
                  <span className="quotes-sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => {
                const t = rows[i];
                const courtesy = l.isCourtesy || t.valor === 0;
                return (
                  <tr key={i}>
                    <td className="num">{i + 1}</td>
                    <td>
                      <select
                        value={l.categoryId}
                        onChange={(e) => setLine(i, { categoryId: e.target.value })}
                        aria-label={`Detalle ítem ${i + 1}`}
                      >
                        <option value="">—</option>
                        {catalogs.categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        required
                        value={l.description}
                        onChange={(e) => setLine(i, { description: e.target.value })}
                        aria-label={`Descripción ítem ${i + 1}`}
                      />
                      {courtesy ? (
                        <div className="quotes-courtesy">
                          <input
                            placeholder="Motivo de la cortesía"
                            value={l.courtesyReason}
                            onChange={(e) => setLine(i, { courtesyReason: e.target.value })}
                          />
                          <input
                            placeholder="Aprobado por"
                            value={l.approvedBy}
                            onChange={(e) => setLine(i, { approvedBy: e.target.value })}
                          />
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={l.days}
                        onChange={(e) => setLine(i, { days: e.target.value })}
                        aria-label={`Días ítem ${i + 1}`}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={l.quantity}
                        onChange={(e) => setLine(i, { quantity: e.target.value })}
                        aria-label={`Cantidad ítem ${i + 1}`}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={l.unitValue}
                        onChange={(e) => setLine(i, { unitValue: e.target.value })}
                        aria-label={`Valor unitario ítem ${i + 1}`}
                      />
                    </td>
                    <td className="num">{formatMoney(t.valor)}</td>
                    <td>
                      <select
                        value={l.supplierId}
                        onChange={(e) => setLine(i, { supplierId: e.target.value })}
                        aria-label={`Proveedor ítem ${i + 1}`}
                      >
                        <option value="">—</option>
                        {catalogs.suppliers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={l.unitCost}
                        onChange={(e) => setLine(i, { unitCost: e.target.value })}
                        aria-label={`Costo unitario ítem ${i + 1}`}
                      />
                    </td>
                    <td className="num">
                      {formatMoney(t.utilidad)}
                      <span className="quotes-muted"> · {formatPct(t.margen)}</span>
                      <label className="quotes-check-inline">
                        <input
                          type="checkbox"
                          checked={l.isCourtesy}
                          onChange={(e) => setLine(i, { isCourtesy: e.target.checked })}
                        />
                        Cortesía
                      </label>
                    </td>
                    <td className="quotes-row-tools">
                      <button
                        type="button"
                        className="quotes-icon-button"
                        onClick={() =>
                          setLines((items) => [
                            ...items.slice(0, i + 1),
                            { ...l, id: null },
                            ...items.slice(i + 1),
                          ])
                        }
                        aria-label={`Duplicar ítem ${i + 1}`}
                        title="Duplicar ítem"
                      >
                        ⧉
                      </button>
                      <button
                        type="button"
                        className="quotes-icon-button quotes-danger"
                        onClick={() => {
                          if (window.confirm(`¿Eliminar el ítem ${i + 1}?`)) {
                            setLines((items) => items.filter((_, idx) => idx !== i));
                          }
                        }}
                        disabled={lines.length === 1}
                        aria-label={`Eliminar ítem ${i + 1}`}
                        title="Eliminar ítem"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="quotes-summary" aria-label="Resumen financiero">
        <div>
          <span>Resumen financiero</span>
          <small className="quotes-muted">Calculado con los ítems actuales</small>
        </div>
        <Metric label="Venta total" value={formatMoney(venta)} />
        <Metric label="Costo total" value={formatMoney(costo)} />
        <Metric label="Utilidad" value={formatMoney(utilidad)} />
        <Metric label="Margen" value={formatPct(margen)} tone="accent" />
      </section>

      {errors.length > 0 ? (
        <ul className="quotes-errors" role="alert">
          {errors.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      ) : null}

      {confirmation ? (
        <div className="quotes-confirm">
          <p>{confirmation.join(" ")}</p>
          <button type="button" disabled={pending} onClick={() => save(form.status, true)}>
            Confirmar y guardar
          </button>
        </div>
      ) : null}

      <div className="quotes-form-footer">
        <Link href={form.code ? `/quotes/${form.code}` : "/quotes"}>Cancelar</Link>
        <div className="quotes-form-actions">
          {isDraft ? (
            <button
              type="button"
              className="quotes-secondary"
              disabled={pending}
              onClick={() => save("Borrador")}
            >
              {pending ? "Guardando…" : "Guardar borrador"}
            </button>
          ) : (
            <button type="submit" className="quotes-secondary" disabled={pending}>
              {pending ? "Guardando…" : "Guardar cambios"}
            </button>
          )}
          {isDraft ? (
            <button type="button" disabled={pending} onClick={() => save("Enviada")}>
              Enviar cotización
            </button>
          ) : null}
        </div>
      </div>
    </form>
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: "accent" }) {
  return (
    <div className={`quotes-metric${tone ? ` quotes-metric-${tone}` : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
