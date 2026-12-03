"use client";

import Link from "next/link";
import { useState } from "react";

type Preview = {
  fileName: string;
  rowsRead: number;
  blankRows: number;
  quotesReady: number;
  linesReady: number;
  skippedExisting: number;
  linesSkippedExisting: number;
  rejectedTotal: number;
  rejected: { code: string | null; rows: number[]; reason: string }[];
  warnings: { message: string; count: number }[];
  totalMismatches: { value: number; cost: number };
  samples: {
    code: string;
    client: string;
    executive: string;
    eventName: string;
    quoteDate: string;
    executionDate: string;
    status: string;
    lines: number;
    value: number;
    cost: number;
  }[];
  lineSamples: {
    code: string;
    category: string;
    supplier: string;
    description: string;
    days: number;
    quantity: number;
    unitValue: number;
    unitCost: number;
    valueTotal: number;
    costTotal: number;
    courtesy: boolean;
  }[];
};

type ImportResult = {
  quotes: number;
  lines: number;
  skipped_existing: number;
  rejected: number;
  already_imported: boolean;
};

const money = (value: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);

export function QuoteImportForm() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);

  async function send(mode: "preview" | "commit") {
    if (!file) {
      setError("Selecciona un archivo .xlsx para continuar.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("mode", mode);
      if (acknowledged) form.set("acknowledged", "true");
      const response = await fetch("/api/quotes/import", { method: "POST", body: form });
      const body = (await response.json()) as {
        ok: boolean;
        message?: string;
        preview?: Preview;
        result?: ImportResult;
      };
      if (!response.ok || !body.ok)
        throw new Error(body.message ?? "No fue posible procesar el archivo.");
      if (mode === "preview" && body.preview) {
        setPreview(body.preview);
        setAcknowledged(false);
        setResult(null);
      }
      if (mode === "commit" && body.result) setResult(body.result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible procesar el archivo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="quote-import-flow">
      <section className="quote-import-card">
        <div className="quote-import-step">
          <span>1</span>
          <div>
            <h2>Selecciona el Excel</h2>
            <p>Usa un archivo .xlsx con una línea por ítem de cotización.</p>
          </div>
        </div>
        <label className="quote-import-file">
          <span>Archivo de cotizaciones</span>
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(event) => {
              setFile(event.currentTarget.files?.[0] ?? null);
              setPreview(null);
              setAcknowledged(false);
              setResult(null);
              setError("");
            }}
          />
        </label>
        {file ? (
          <p className="quote-import-selected">
            {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
          </p>
        ) : null}
        <button
          className="quotes-btn quotes-btn-secondary"
          type="button"
          disabled={!file || loading}
          onClick={() => void send("preview")}
        >
          {loading && !preview ? "Revisando…" : "Revisar archivo"}
        </button>
      </section>

      <aside className="quote-import-note">
        <strong>Columnas que se reconocen</strong>
        <p>
          Código, cliente, ejecutivo, fecha de ejecución, detalle, descripción, días, cantidad y
          valor unitario.
        </p>
        <p>
          Proveedor y costo son opcionales; también se reconocen fecha de cotización, evento,
          estado, factura, notas y totales cuando el archivo los incluye.
        </p>
        <p>
          La importación no reemplaza cotizaciones existentes. Las organiza por código y crea las
          líneas con las categorías y catálogos de Cotizaciones.
        </p>
        <p>Máximo: 8 MB por archivo, 1.000 cotizaciones y 10.000 líneas por importación.</p>
      </aside>

      {error ? (
        <p className="quote-import-error" role="alert">
          {error}
        </p>
      ) : null}

      {preview ? (
        <section className="quote-import-card" aria-labelledby="quote-import-preview-title">
          <div className="quote-import-step">
            <span>2</span>
            <div>
              <h2 id="quote-import-preview-title">Vista previa</h2>
              <p>Comprueba los registros antes de guardarlos en la organización activa.</p>
            </div>
          </div>
          <div className="quote-import-stats">
            <div>
              <strong>{preview.quotesReady}</strong>
              <span>Nuevas cotizaciones</span>
            </div>
            <div>
              <strong>{preview.linesReady.toLocaleString("es-CO")}</strong>
              <span>Líneas nuevas</span>
            </div>
            <div>
              <strong>{preview.skippedExisting}</strong>
              <span>Códigos existentes</span>
            </div>
            <div>
              <strong>{preview.linesSkippedExisting.toLocaleString("es-CO")}</strong>
              <span>Líneas omitidas por código existente</span>
            </div>
            <div>
              <strong>{preview.rejectedTotal}</strong>
              <span>Grupos rechazados</span>
            </div>
          </div>
          {preview.skippedExisting > 0 ? (
            <div className="quote-import-duplicate" role="status">
              <strong>
                {preview.quotesReady === 0
                  ? "Estas cotizaciones ya están cargadas"
                  : "Se omitirán las cotizaciones que ya existen"}
              </strong>
              <p>
                {preview.skippedExisting.toLocaleString("es-CO")} códigos y{" "}
                {preview.linesSkippedExisting.toLocaleString("es-CO")} líneas ya están en la
                organización. No se duplicarán ni se reemplazarán.
                {preview.quotesReady === 0
                  ? " No hay cotizaciones nuevas para guardar."
                  : " Solo se agregarán las cotizaciones nuevas."}
                {preview.rejectedTotal > 0
                  ? ` Además, ${preview.rejectedTotal.toLocaleString("es-CO")} grupos no se pueden cargar; revisa el detalle de rechazos.`
                  : ""}
              </p>
            </div>
          ) : null}
          <p className="quote-import-selected">
            {preview.rowsRead.toLocaleString("es-CO")} filas revisadas ·{" "}
            {preview.blankRows.toLocaleString("es-CO")} vacías omitidas
          </p>

          <div className="quote-import-calculation" role="note">
            <strong>Revisa los totales antes de importar</strong>
            <p>
              El módulo calcula los totales como días × cantidad × valor o costo unitario. Los
              totales originales del Excel no reemplazan ese cálculo.
            </p>
            <p>
              Diferencias encontradas: venta en {preview.totalMismatches.value} líneas y costo en{" "}
              {preview.totalMismatches.cost} líneas.
            </p>
          </div>

          {preview.warnings.length ? (
            <div className="quote-import-warnings">
              <h3>Advertencias de la revisión</h3>
              <ul>
                {preview.warnings.map((warning) => (
                  <li key={warning.message}>
                    <strong>{warning.count}</strong> · {warning.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {preview.samples.length ? (
            <div className="quotes-table-wrap quote-import-preview-table">
              <table className="quotes-table quotes-items-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Cliente</th>
                    <th>Ejecutivo</th>
                    <th>Evento</th>
                    <th>Fecha de cotización</th>
                    <th>Ejecución</th>
                    <th>Estado</th>
                    <th>Líneas</th>
                    <th>Venta calculada</th>
                    <th>Costo calculado</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.samples.map((sample) => (
                    <tr key={sample.code}>
                      <td>{sample.code}</td>
                      <td>{sample.client}</td>
                      <td>{sample.executive}</td>
                      <td>{sample.eventName}</td>
                      <td>{sample.quoteDate}</td>
                      <td>{sample.executionDate}</td>
                      <td>{sample.status}</td>
                      <td>{sample.lines}</td>
                      <td>{money(sample.value)}</td>
                      <td>{money(sample.cost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.quotesReady > preview.samples.length ? (
                <p>
                  Mostrando {preview.samples.length} de {preview.quotesReady} cotizaciones.
                </p>
              ) : null}
            </div>
          ) : null}

          {preview.lineSamples.length ? (
            <div className="quote-import-line-preview">
              <h3>Muestra de ítems importados</h3>
              <div className="quotes-table-wrap quote-import-preview-table">
                <table className="quotes-table quotes-items-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Categoría</th>
                      <th>Descripción</th>
                      <th>Proveedor</th>
                      <th>Días</th>
                      <th>Cantidad</th>
                      <th>Valor unitario</th>
                      <th>Costo unitario</th>
                      <th>Venta calculada</th>
                      <th>Costo calculado</th>
                      <th>Cortesía</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.lineSamples.map((line, index) => (
                      <tr key={`${line.code}-${index}`}>
                        <td>{line.code}</td>
                        <td>{line.category}</td>
                        <td>{line.description}</td>
                        <td>{line.supplier}</td>
                        <td>{line.days}</td>
                        <td>{line.quantity}</td>
                        <td>{money(line.unitValue)}</td>
                        <td>{money(line.unitCost)}</td>
                        <td>{money(line.valueTotal)}</td>
                        <td>{money(line.costTotal)}</td>
                        <td>{line.courtesy ? "Sí" : "No"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {preview.linesReady > preview.lineSamples.length ? (
                  <p>
                    Mostrando {preview.lineSamples.length} de{" "}
                    {preview.linesReady.toLocaleString("es-CO")} líneas.
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {preview.rejected.length ? (
            <details className="quote-import-rejections">
              <summary>Ver grupos rechazados ({preview.rejectedTotal})</summary>
              <ul>
                {preview.rejected.map((item, index) => (
                  <li key={`${item.code ?? "fila"}-${index}`}>
                    <strong>{item.code ?? `Fila ${item.rows.join(", ")}`}</strong> · {item.reason}
                  </li>
                ))}
              </ul>
              {preview.rejectedTotal > preview.rejected.length ? (
                <p>Se muestran los primeros {preview.rejected.length} rechazos.</p>
              ) : null}
            </details>
          ) : null}

          {preview.quotesReady > 0 && !result ? (
            <div className="quote-import-confirm">
              <label>
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(event) => setAcknowledged(event.currentTarget.checked)}
                />
                <span>
                  Revisé la vista previa, las diferencias de totales y los rechazos. Confirmo que
                  quiero importar las cotizaciones válidas.
                </span>
              </label>
              <button
                className="quotes-btn quotes-btn-primary"
                type="button"
                disabled={!acknowledged || loading}
                onClick={() => void send("commit")}
              >
                {loading ? "Importando…" : `Importar ${preview.quotesReady} cotizaciones`}
              </button>
            </div>
          ) : null}

          {result ? (
            <div
              className={
                result.already_imported
                  ? "quote-import-success quote-import-duplicate"
                  : "quote-import-success"
              }
              role="status"
            >
              <strong>
                {result.already_imported
                  ? "Este archivo ya se había importado."
                  : "Importación finalizada."}
              </strong>
              <p>
                {result.quotes} cotizaciones y {result.lines.toLocaleString("es-CO")} líneas nuevas;{" "}
                {result.skipped_existing} existentes omitidas; {result.rejected} grupos rechazados.
              </p>
              <Link className="quotes-btn quotes-btn-secondary" href="/quotes">
                Volver a cotizaciones
              </Link>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
