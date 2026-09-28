"use client";

import Link from "next/link";
import { useState } from "react";
import { href, labels, type Database, type Module, type Resource } from "@/lib/workspace/model";
import { Badge, EmptyState, Icon } from "./ui";

export function Catalog({
  module,
  rows,
  initialStatus = "",
  initialQuery = "",
  create,
}: {
  module: Module;
  rows: (Resource | Database)[];
  initialStatus?: string;
  initialQuery?: string;
  create?: () => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState(initialStatus);
  const [type, setType] = useState("");
  const [owner, setOwner] = useState("");
  const filtered = rows.filter(
    (r) =>
      `${r.name} ${r.owner} ${r.provider}`
        .toLocaleLowerCase("es")
        .includes(query.toLocaleLowerCase("es")) &&
      (!status || r.status === status) &&
      (!type || ("type" in r ? r.type : r.kind) === type) &&
      (!owner || r.owner === owner),
  );
  const types = [...new Set(rows.map((r) => ("type" in r ? r.type : r.kind)))];
  function exportCsv() {
    const cell = (v: string) =>
      `"${(/^[=+@\-\t\r]/.test(v) ? "'" : "") + v.replaceAll('"', '""')}"`;
    const csv = [
      ["DATOS DEMO", "Responsable", "Proveedor", "Estado"],
      ...filtered.map((r) => [r.name, r.owner, r.provider, labels[r.status]]),
    ]
      .map((row) => row.map(cell).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `hero-${module}-demo.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <div className="filter-bar">
        <label className="search-field">
          <Icon name="search" />
          <input
            aria-label="Buscar registros"
            placeholder="Buscar por nombre, responsable o proveedor…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Filtrar por estado"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">Todos los estados</option>
          {[...new Set(rows.map((r) => r.status))].map((s) => (
            <option key={s} value={s}>
              {labels[s]}
            </option>
          ))}
        </select>
        {types.length > 1 ? (
          <select
            aria-label="Filtrar por tipo"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">Todos los tipos</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {labels[t]}
              </option>
            ))}
          </select>
        ) : null}
        <select
          aria-label="Filtrar por responsable"
          value={owner}
          onChange={(e) => setOwner(e.target.value)}
        >
          <option value="">Todos los responsables</option>
          {[...new Set(rows.map((r) => r.owner))].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </div>
      <div className="list-caption">
        <span>
          {filtered.length} {filtered.length === 1 ? "registro" : "registros"}
        </span>
        {filtered.length ? (
          <button className="text-button" onClick={exportCsv}>
            <Icon name="download" size={16} /> Exportar lista demo
          </button>
        ) : null}
      </div>
      {filtered.length ? (
        module === "applications" ? (
          <div className="application-grid">
            {filtered.map((r) => (
              <article className="application-card" key={r.id}>
                <div className="card-top">
                  <span className="application-mark">{r.name.charAt(0)}</span>
                  <Badge value={r.status} />
                </div>
                <h2>{r.name}</h2>
                <p>{r.description}</p>
                <div className="application-owner">
                  <Icon name="users" size={16} />
                  {r.owner}
                </div>
                <footer>
                  <span>{labels[r.environment]}</span>
                  <Link
                    className="text-link"
                    href={`${href(module)}?id=${encodeURIComponent(r.id)}`}
                  >
                    Ver aplicación <Icon name="arrow" size={16} />
                  </Link>
                </footer>
              </article>
            ))}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Recurso</th>
                  <th>Tipo</th>
                  <th>Responsable</th>
                  <th>Estado</th>
                  <th>
                    <span className="sr-only">Acción</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.name}</strong>
                      <small>{r.provider || "Proveedor sin registrar"}</small>
                    </td>
                    <td>{labels["type" in r ? r.type : r.kind]}</td>
                    <td>{r.owner}</td>
                    <td>
                      <Badge value={r.status} />
                    </td>
                    <td>
                      <Link
                        className="text-link"
                        aria-label={`Ver detalle de ${r.name}`}
                        href={`${href(module)}?id=${encodeURIComponent(r.id)}`}
                      >
                        Ver detalle →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <EmptyState
          title={rows.length ? "No encontramos coincidencias" : "Todavía no hay registros"}
          action={
            rows.length ? (
              <button
                className="button-secondary"
                onClick={() => {
                  setQuery("");
                  setStatus("");
                  setType("");
                  setOwner("");
                }}
              >
                Limpiar filtros
              </button>
            ) : create ? (
              <button onClick={create}>
                <Icon name="plus" /> Crear primer registro demo
              </button>
            ) : null
          }
        >
          {rows.length
            ? "Prueba con otro nombre o cambia los filtros."
            : "Los registros aparecerán aquí cuando se agreguen a la demostración."}
        </EmptyState>
      )}
    </>
  );
}
