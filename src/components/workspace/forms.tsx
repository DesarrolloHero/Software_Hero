"use client";

import { useState, type FormEvent } from "react";
import {
  databaseSchema,
  resourceSchema,
  safeUrl,
  ticketSchema,
  type Database,
  type Resource,
  type Ticket,
  type WorkspaceData,
} from "@/lib/workspace/model";
import { Field } from "./ui";

type Entry =
  | { kind: "resource"; value: Resource }
  | { kind: "database"; value: Database }
  | { kind: "ticket"; value: Ticket };
export type FormKind = Resource["kind"] | "internal" | "external" | "incident" | "request";
export function EntryForm({
  kind,
  data,
  resourceId,
  businessUnit = "hero",
  submit,
  cancel,
}: {
  kind: FormKind;
  data: WorkspaceData;
  resourceId?: string;
  businessUnit?: "hero" | "nimbo";
  submit: (entry: Entry) => void;
  cancel: () => void;
}) {
  const [error, setError] = useState("");
  const ticket = kind === "incident" || kind === "request";
  const database = kind === "internal" || kind === "external";
  const resources = [...data.resources, ...data.databases];
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const fields = new FormData(event.currentTarget);
    const get = (name: string) => String(fields.get(name) ?? "").trim();
    const now = new Date().toISOString();
    const id = `${ticket ? (kind === "incident" ? "INC" : "SOL") : "DEMO"}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    if (ticket) {
      const parsed = ticketSchema.safeParse({
        id,
        type: kind,
        title: get("name"),
        resourceId: get("resource"),
        description: get("description"),
        category: get("category"),
        priority: get("priority") || "medium",
        status: kind === "incident" ? "open" : "pending",
        reporter: "Mi usuario demo",
        assignee: "Sin asignar",
        createdAt: now,
        updatedAt: now,
        comments: [],
      });
      if (!parsed.success) {
        setError("Completa el título, el recurso y una descripción de al menos 10 caracteres.");
        return;
      }
      submit({ kind: "ticket", value: parsed.data });
      return;
    }
    if (get("url") && !safeUrl(get("url"))) {
      setError("Usa una dirección http o https sin credenciales.");
      return;
    }
    const common = {
      id,
      name: get("name"),
      description: get("description"),
      owner: get("owner"),
      status: "unknown",
      environment: get("environment"),
      url: get("url"),
      provider: get("provider"),
      relatedId: get("resource"),
      checkedAt: null,
      renewalAt: get("renewal") ? `${get("renewal")}T12:00:00Z` : null,
      details: {},
    };
    if (database) {
      const parsed = databaseSchema.safeParse(
        kind === "internal"
          ? {
              ...common,
              type: kind,
              classification: get("classification"),
              businessUnit: get("businessUnit"),
              engine: get("engine"),
              backupStatus: "unknown",
              restoredAt: null,
            }
          : {
              ...common,
              type: kind,
              classification: get("classification"),
              organization: get("organization"),
              access: get("access"),
              direction: get("direction"),
              authorizationExpiresAt: null,
              lastSyncAt: null,
            },
      );
      if (!parsed.success) {
        setError("Revisa los campos obligatorios de la base de datos.");
        return;
      }
      submit({ kind: "database", value: parsed.data });
      return;
    }
    const details: Record<string, string> = {};
    if (kind === "cost") {
      details["Costo declarado (demo)"] = `${get("amount")} ${get("currency")}`;
      details["Periodicidad"] = get("frequency");
    }
    if (kind === "provider") details["Contacto"] = get("contact");
    if (kind === "client") details["Contacto"] = get("contact");
    if (kind === "application") details["Repositorio"] = get("repository") || "Sin registrar";
    if (kind === "integration") {
      details["Dirección"] = get("direction");
      details["Modo de acceso"] = get("access");
    }
    const parsed = resourceSchema.safeParse({ ...common, kind, details });
    if (!parsed.success) {
      setError("Completa el nombre y la persona responsable.");
      return;
    }
    submit({ kind: "resource", value: parsed.data });
  }
  return (
    <form className="entry-form" onSubmit={save}>
      <p className="form-notice">
        Demostración local. Se guarda en esta pestaña; no se envía al equipo. Usa información
        ficticia.
      </p>
      <Field label={ticket ? "Título *" : "Nombre *"}>
        <input
          name="name"
          required
          maxLength={120}
          placeholder={
            ticket ? "Describe brevemente lo que necesitas" : "Un nombre fácil de reconocer"
          }
          autoFocus
        />
      </Field>
      {ticket ? (
        <Field label="Recurso relacionado *">
          <select name="resource" required defaultValue={resourceId ?? ""}>
            <option value="" disabled>
              Selecciona un recurso
            </option>
            {resources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
            <option value="general">Otro / no lo encuentro</option>
          </select>
        </Field>
      ) : null}
      <Field label={ticket ? "Descripción y motivo *" : "¿Para qué se utiliza?"}>
        <textarea
          name="description"
          rows={3}
          required={ticket}
          minLength={ticket ? 10 : undefined}
          maxLength={3000}
          placeholder={
            ticket
              ? "Cuéntanos qué ocurre o por qué necesitas este acceso."
              : "Explica su uso en una frase."
          }
        />
      </Field>
      {ticket ? (
        <div className="form-grid">
          <Field label={kind === "incident" ? "Tipo de problema *" : "Acceso solicitado *"}>
            <select name="category">
              {(kind === "incident"
                ? [
                    "No puedo ingresar",
                    "Página caída",
                    "Información incorrecta",
                    "Problema visual",
                    "Error funcional",
                    "Pago",
                    "Base de datos",
                    "Otro",
                  ]
                : ["Solo consulta", "Edición", "Administración (requiere revisión)"]
              ).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </Field>
          {kind === "incident" ? (
            <Field label="¿Cuánto afecta tu trabajo?">
              <select name="priority">
                <option value="low">Baja · puedo continuar</option>
                <option value="medium">Media · dificulta mi trabajo</option>
                <option value="high">Alta · no puedo trabajar</option>
                <option value="critical">Crítica · afecta a todo el equipo</option>
              </select>
            </Field>
          ) : null}
        </div>
      ) : (
        <>
          <div className="form-grid">
            <Field label="Responsable *">
              <input name="owner" required maxLength={120} placeholder="Persona o equipo" />
            </Field>
            <Field label="Proveedor">
              <input name="provider" maxLength={120} />
            </Field>
          </div>
          <div className="form-grid">
            <Field label="Entorno">
              <select name="environment">
                <option value="unknown">Sin definir</option>
                <option value="development">Desarrollo</option>
                <option value="staging">Pruebas</option>
                <option value="production">Producción</option>
              </select>
            </Field>
            <Field label="Aplicación relacionada">
              <select name="resource" defaultValue="">
                <option value="">Sin relación</option>
                {data.resources
                  .filter((r) => r.kind === "application")
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
              </select>
            </Field>
          </div>
          {!database ? (
            <Field
              label="URL pública o de administración"
              hint="No incluyas contraseñas, tokens ni enlaces con secretos."
            >
              <input name="url" type="url" maxLength={2000} placeholder="https://" />
            </Field>
          ) : null}
          {kind === "application" ? (
            <Field label="Repositorio (referencia)">
              <input name="repository" maxLength={500} />
            </Field>
          ) : null}
          {database ? (
            <Field label="Clasificación">
              <select name="classification">
                <option value="unknown">Sin clasificar</option>
                <option value="public">Pública</option>
                <option value="internal">Interna</option>
                <option value="confidential">Confidencial</option>
                <option value="restricted">Restringida</option>
              </select>
            </Field>
          ) : null}
          {kind === "internal" ? (
            <Field label="Empresa *">
              <select name="businessUnit" defaultValue={businessUnit} required>
                <option value="hero">Hero</option>
                <option value="nimbo">Nimbo Producciones</option>
              </select>
            </Field>
          ) : null}
          {kind === "internal" ? (
            <Field label="Motor *">
              <input name="engine" required placeholder="Por ejemplo, PostgreSQL" maxLength={100} />
            </Field>
          ) : null}
          {kind === "external" ? (
            <Field label="Organización propietaria *">
              <input name="organization" required maxLength={120} />
            </Field>
          ) : null}
          {kind === "external" || kind === "integration" ? (
            <div className="form-grid">
              <Field label="Modo de acceso">
                <select name="access">
                  <option value="read_only">Solo lectura</option>
                  <option value="read_write">Lectura y escritura</option>
                  <option value="api">API</option>
                  <option value="webhook">Webhook</option>
                  <option value="file_import">Importación</option>
                  <option value="sync">Sincronización</option>
                  <option value="other">Otro</option>
                </select>
              </Field>
              <Field label="Dirección de datos">
                <select name="direction">
                  <option value="inbound">Hacia Hero</option>
                  <option value="outbound">Desde Hero</option>
                  <option value="bidirectional">Ambas direcciones</option>
                </select>
              </Field>
            </div>
          ) : null}
          {kind === "cost" ? (
            <>
              <div className="form-grid">
                <Field label="Costo declarado *">
                  <input name="amount" type="number" min="0" step="0.01" required />
                </Field>
                <Field label="Moneda">
                  <select name="currency">
                    <option>COP</option>
                    <option>USD</option>
                    <option>EUR</option>
                  </select>
                </Field>
              </div>
              <Field label="Periodicidad">
                <select name="frequency">
                  <option>Mensual</option>
                  <option>Anual</option>
                  <option>Pago único</option>
                </select>
              </Field>
            </>
          ) : null}
          {kind === "provider" || kind === "client" ? (
            <Field label="Contacto">
              <input
                name="contact"
                type="email"
                maxLength={254}
                placeholder="contacto@ejemplo.test"
              />
            </Field>
          ) : null}
          {["domain", "certificate", "hosting", "cost"].includes(kind) ? (
            <Field label="Próxima renovación">
              <input name="renewal" type="date" />
            </Field>
          ) : null}
        </>
      )}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <footer className="form-actions">
        <button type="button" className="button-secondary" onClick={cancel}>
          Cancelar
        </button>
        <button type="submit">
          {kind === "incident"
            ? "Guardar reporte demo"
            : ticket
              ? "Guardar solicitud demo"
              : "Guardar registro demo"}
        </button>
      </footer>
    </form>
  );
}
