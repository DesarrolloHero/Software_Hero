"use client";

import { useState, type FormEvent } from "react";
import type { Quote, Tariff } from "@/lib/workspace/model";
import { Dialog, EmptyState, Icon } from "./ui";
import "./pricing-quotes.css";

const currencies: Tariff["currency"][] = ["COP", "USD", "EUR"];
const currencyFormat = (amount: number, currency: Tariff["currency"]) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);

export function PricingQuotes({
  tariffs,
  quotes,
  saveTariff,
  saveQuote,
}: {
  tariffs: Tariff[];
  quotes: Quote[];
  saveTariff: (tariff: Tariff) => boolean;
  saveQuote: (quote: Quote) => boolean;
}) {
  const [tab, setTab] = useState<"tariffs" | "quotes">("tariffs");
  const [tariffDialog, setTariffDialog] = useState(false);
  const [quoteDialog, setQuoteDialog] = useState(false);
  const [quoteCurrency, setQuoteCurrency] = useState<Tariff["currency"]>("COP");
  const [selectedTariffs, setSelectedTariffs] = useState<Record<string, number>>({});
  const [formError, setFormError] = useState("");
  const availableTariffs = tariffs.filter((tariff) => tariff.active);
  const quoteTariffs = availableTariffs.filter((tariff) => tariff.currency === quoteCurrency);
  const selectedLines = quoteTariffs.filter((tariff) => (selectedTariffs[tariff.id] ?? 0) > 0);
  const total = selectedLines.reduce(
    (sum, tariff) => sum + tariff.rate * selectedTariffs[tariff.id],
    0,
  );

  function submitTariff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const tariff: Tariff = {
      id: crypto.randomUUID(),
      name: String(form.get("name") ?? "").trim(),
      description: String(form.get("description") ?? "").trim(),
      unit: String(form.get("unit") ?? "").trim(),
      currency: String(form.get("currency") ?? "COP") as Tariff["currency"],
      rate: Number(form.get("rate")),
      active: true,
      updatedAt: new Date().toISOString(),
    };
    if (!tariff.name || !tariff.unit || !Number.isFinite(tariff.rate) || tariff.rate <= 0) {
      setFormError("Ingresa servicio, unidad y una tarifa mayor que cero.");
      return;
    }
    if (saveTariff(tariff)) {
      setTariffDialog(false);
      setFormError("");
    } else {
      setFormError("No pudimos guardar la tarifa. Revisa el aviso y vuelve a intentarlo.");
    }
  }

  function submitQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!selectedLines.length) {
      setFormError("Selecciona al menos un servicio para la cotización.");
      return;
    }
    const quote: Quote = {
      id: `COT-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      client: String(form.get("client") ?? "").trim(),
      createdAt: new Date().toISOString(),
      validUntil: String(form.get("validUntil") ?? ""),
      currency: quoteCurrency,
      status: "draft",
      notes: String(form.get("notes") ?? "").trim(),
      lines: selectedLines.map((tariff) => ({
        tariffId: tariff.id,
        description: tariff.name,
        unit: tariff.unit,
        quantity: selectedTariffs[tariff.id],
        unitPrice: tariff.rate,
      })),
    };
    if (!quote.client || !quote.validUntil) {
      setFormError("Completa el cliente y la fecha de vigencia.");
      return;
    }
    if (quote.validUntil < new Date().toISOString().slice(0, 10)) {
      setFormError("La vigencia debe terminar hoy o en una fecha futura.");
      return;
    }
    if (saveQuote(quote)) {
      setQuoteDialog(false);
      setSelectedTariffs({});
      setFormError("");
      setTab("quotes");
    } else {
      setFormError("No pudimos guardar la cotización. Revisa el aviso y vuelve a intentarlo.");
    }
  }

  return (
    <section className="pricing-quotes">
      <div className="pricing-tabs" role="tablist" aria-label="Tarifario y cotizaciones">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "tariffs"}
          onClick={() => setTab("tariffs")}
        >
          Tarifario
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "quotes"}
          onClick={() => setTab("quotes")}
        >
          Cotizaciones <span>{quotes.length}</span>
        </button>
      </div>

      {tab === "tariffs" ? (
        <>
          <div className="pricing-heading">
            <div>
              <p className="section-kicker">SERVICIOS Y PRECIOS</p>
              <h2>Tarifario</h2>
              <p>Define los precios de referencia que podrás incluir en una cotización.</p>
            </div>
            <button type="button" onClick={() => setTariffDialog(true)}>
              <Icon name="plus" size={17} /> Agregar tarifa
            </button>
          </div>
          {tariffs.length ? (
            <div className="pricing-table-wrap">
              <table className="pricing-table">
                <thead>
                  <tr>
                    <th>Servicio</th>
                    <th>Unidad</th>
                    <th>Tarifa</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {tariffs.map((tariff) => (
                    <tr key={tariff.id}>
                      <td>
                        <strong>{tariff.name}</strong>
                        {tariff.description ? <small>{tariff.description}</small> : null}
                      </td>
                      <td>{tariff.unit}</td>
                      <td>{currencyFormat(tariff.rate, tariff.currency)}</td>
                      <td>
                        <span className={`pricing-status ${tariff.active ? "is-active" : ""}`}>
                          {tariff.active ? "Activa" : "Pausada"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="Tu tarifario está vacío">
              Agrega los servicios y precios aprobados por tu equipo. No incluimos valores de
              ejemplo.
            </EmptyState>
          )}
        </>
      ) : (
        <>
          <div className="pricing-heading">
            <div>
              <p className="section-kicker">PROPUESTAS COMERCIALES</p>
              <h2>Cotizaciones</h2>
              <p>Prepara cotizaciones con tarifas de una sola moneda por documento.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuoteDialog(true);
                setFormError("");
              }}
            >
              <Icon name="plus" size={17} /> Nueva cotización
            </button>
          </div>
          {quotes.length ? (
            <div className="pricing-quote-list">
              {quotes.map((quote) => (
                <article className="pricing-quote-card" key={quote.id}>
                  <div>
                    <strong>{quote.client}</strong>
                    <small>
                      {quote.id} · Vigente hasta {quote.validUntil}
                    </small>
                  </div>
                  <span className="pricing-status">Borrador local</span>
                  <strong>
                    {currencyFormat(
                      quote.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0),
                      quote.currency,
                    )}
                  </strong>
                  <details>
                    <summary>Ver detalle</summary>
                    <ul>
                      {quote.lines.map((line, index) => (
                        <li key={`${quote.id}-${index}`}>
                          <span>
                            {line.description} · {line.quantity} {line.unit}
                          </span>
                          <strong>
                            {currencyFormat(line.quantity * line.unitPrice, quote.currency)}
                          </strong>
                        </li>
                      ))}
                    </ul>
                    {quote.notes ? <p>{quote.notes}</p> : null}
                  </details>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState title="Aún no hay cotizaciones">
              Agrega tarifas al catálogo y prepara una cotización para un cliente.
            </EmptyState>
          )}
        </>
      )}

      {tariffDialog ? (
        <Dialog
          title="Agregar tarifa"
          close={() => {
            setTariffDialog(false);
            setFormError("");
          }}
        >
          <form className="entry-form" onSubmit={submitTariff}>
            <p className="form-notice">
              Se guardará solo en esta sesión de demostración. Registra únicamente precios
              aprobados.
            </p>
            <label className="field">
              <span>Servicio *</span>
              <input name="name" required maxLength={120} />
            </label>
            <label className="field">
              <span>Descripción</span>
              <textarea name="description" maxLength={500} rows={2} />
            </label>
            <div className="form-grid">
              <label className="field">
                <span>Unidad de cobro *</span>
                <input name="unit" required maxLength={60} placeholder="hora, proyecto, pieza…" />
              </label>
              <label className="field">
                <span>Moneda</span>
                <select name="currency" defaultValue="COP">
                  {currencies.map((currency) => (
                    <option key={currency}>{currency}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              <span>Tarifa por unidad *</span>
              <input
                name="rate"
                type="number"
                min="0.01"
                max="1000000000000"
                step="0.01"
                required
              />
            </label>
            {formError ? (
              <p className="form-error" role="alert">
                {formError}
              </p>
            ) : null}
            <footer className="form-actions">
              <button
                type="button"
                className="button-secondary"
                onClick={() => setTariffDialog(false)}
              >
                Cancelar
              </button>
              <button type="submit">Guardar tarifa</button>
            </footer>
          </form>
        </Dialog>
      ) : null}

      {quoteDialog ? (
        <Dialog
          title="Nueva cotización"
          close={() => {
            setQuoteDialog(false);
            setFormError("");
          }}
        >
          <form className="entry-form" onSubmit={submitQuote}>
            <p className="form-notice">
              Borrador local de demostración. No se envía al cliente ni genera una factura.
            </p>
            <div className="form-grid">
              <label className="field">
                <span>Cliente *</span>
                <input name="client" required maxLength={160} />
              </label>
              <label className="field">
                <span>Vigente hasta *</span>
                <input name="validUntil" type="date" required />
              </label>
            </div>
            <label className="field">
              <span>Moneda de la cotización</span>
              <select
                value={quoteCurrency}
                onChange={(event) => {
                  setQuoteCurrency(event.target.value as Tariff["currency"]);
                  setSelectedTariffs({});
                }}
              >
                {currencies.map((currency) => (
                  <option key={currency}>{currency}</option>
                ))}
              </select>
            </label>
            <fieldset className="quote-line-picker">
              <legend>Servicios del tarifario</legend>
              {quoteTariffs.length ? (
                quoteTariffs.map((tariff) => (
                  <label className="quote-line-option" key={tariff.id}>
                    <input
                      type="checkbox"
                      checked={(selectedTariffs[tariff.id] ?? 0) > 0}
                      onChange={(event) =>
                        setSelectedTariffs((current) => ({
                          ...current,
                          [tariff.id]: event.target.checked ? current[tariff.id] || 1 : 0,
                        }))
                      }
                    />
                    <span>
                      <strong>{tariff.name}</strong>
                      <small>
                        {currencyFormat(tariff.rate, tariff.currency)} / {tariff.unit}
                      </small>
                    </span>
                    <input
                      aria-label={`Cantidad de ${tariff.name}`}
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={selectedTariffs[tariff.id] || ""}
                      onChange={(event) =>
                        setSelectedTariffs((current) => ({
                          ...current,
                          [tariff.id]: Number(event.target.value),
                        }))
                      }
                    />
                  </label>
                ))
              ) : (
                <p>
                  No hay tarifas activas en {quoteCurrency}. Agrega primero un servicio con esa
                  moneda.
                </p>
              )}
            </fieldset>
            <label className="field">
              <span>Notas</span>
              <textarea name="notes" maxLength={2000} rows={2} />
            </label>
            <div className="quote-total">
              <span>Subtotal sin impuestos</span>
              <strong>{currencyFormat(total, quoteCurrency)}</strong>
            </div>
            {formError ? (
              <p className="form-error" role="alert">
                {formError}
              </p>
            ) : null}
            <footer className="form-actions">
              <button
                type="button"
                className="button-secondary"
                onClick={() => setQuoteDialog(false)}
              >
                Cancelar
              </button>
              <button type="submit">Guardar borrador</button>
            </footer>
          </form>
        </Dialog>
      ) : null}
    </section>
  );
}
