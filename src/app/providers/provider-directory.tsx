"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Dialog, Field } from "@/components/workspace/ui";
import type { ProviderCreateInput, ProviderUpdateInput } from "@/contracts/provider";
import type { ProviderRow } from "./page";
import { createProviderAction, deleteProviderAction, updateProviderAction } from "./actions";

type Directory = {
  organization: { id: string; name: string };
  providers: ProviderRow[];
  canManage: boolean;
};
type FormMode = { kind: "create" } | { kind: "edit"; provider: ProviderRow } | null;

const text = (data: FormData, name: string) => String(data.get(name) ?? "").trim();
const optional = (data: FormData, name: string) => text(data, name) || null;

function ProviderForm({
  mode,
  organizationId,
  close,
  saved,
}: {
  mode: Exclude<FormMode, null>;
  organizationId: string;
  close: () => void;
  saved: () => void;
}) {
  const provider = mode.kind === "edit" ? mode.provider : null;
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const fields = new FormData(event.currentTarget);
    const formal = text(fields, "isFormal");
    const common = {
      organizationId,
      name: text(fields, "name"),
      contact: optional(fields, "contact"),
      isFormal: formal === "unknown" ? null : formal === "yes",
      service: text(fields, "service"),
      accountManager: optional(fields, "accountManager"),
      notes: optional(fields, "notes"),
      status: text(fields, "status") as "active" | "inactive",
    } satisfies ProviderCreateInput;
    startTransition(() => {
      const request = provider
        ? updateProviderAction({ ...common, id: provider.id } satisfies ProviderUpdateInput)
        : createProviderAction(common);
      void request.then((result) => (result.ok ? saved() : setError(result.error)));
    });
  }

  return (
    <form className="entry-form" onSubmit={submit}>
      <div className="form-grid">
        <Field label="Nombre">
          <input name="name" required maxLength={240} defaultValue={provider?.name} />
        </Field>
        <Field label="Contacto">
          <input name="contact" maxLength={240} defaultValue={provider?.contact ?? ""} />
        </Field>
      </div>
      <div className="form-grid">
        <Field label="Servicio">
          <input name="service" required maxLength={240} defaultValue={provider?.service} />
        </Field>
        <Field label="Ejecutivo / Productor">
          <input
            name="accountManager"
            maxLength={200}
            defaultValue={provider?.account_manager ?? ""}
          />
        </Field>
      </div>
      <div className="form-grid">
        <Field label="Proveedor formal">
          <select
            name="isFormal"
            defaultValue={
              provider?.is_formal == null ? "unknown" : provider.is_formal ? "yes" : "no"
            }
          >
            <option value="unknown">Sin definir</option>
            <option value="yes">Sí</option>
            <option value="no">No</option>
          </select>
        </Field>
        <Field label="Estado">
          <select name="status" defaultValue={provider?.status ?? "active"}>
            <option value="active">Activo</option>
            <option value="inactive">Inactivo</option>
          </select>
        </Field>
      </div>
      <Field label="Notas">
        <textarea name="notes" maxLength={2000} rows={4} defaultValue={provider?.notes ?? ""} />
      </Field>
      {error ? (
        <p className="error-banner" role="alert">
          {error}
        </p>
      ) : null}
      <div className="form-actions">
        <button className="button-secondary" type="button" onClick={close} disabled={pending}>
          Cancelar
        </button>
        <button className="button-primary" type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Guardar proveedor"}
        </button>
      </div>
    </form>
  );
}

export function ProviderDirectory({ organizations }: { organizations: Directory[] }) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(organizations[0]?.organization.id ?? "");
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<FormMode>(null);
  const [feedback, setFeedback] = useState("");
  const [pending, startTransition] = useTransition();
  const selected =
    organizations.find((item) => item.organization.id === selectedId) ?? organizations[0];
  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("es");
    if (!needle || !selected) return selected?.providers ?? [];
    return selected.providers.filter((provider) =>
      [provider.name, provider.contact, provider.service, provider.account_manager].some((value) =>
        value?.toLocaleLowerCase("es").includes(needle),
      ),
    );
  }, [query, selected]);

  if (!selected)
    return (
      <section className="panel">
        <h2>Sin organizaciones disponibles</h2>
      </section>
    );

  function saved() {
    setForm(null);
    setFeedback("El proveedor se guardó correctamente.");
    router.refresh();
  }
  function remove(provider: ProviderRow) {
    if (!window.confirm(`¿Eliminar definitivamente a ${provider.name}?`)) return;
    startTransition(
      () =>
        void deleteProviderAction({
          id: provider.id,
          organizationId: selected.organization.id,
        }).then((result) => {
          setFeedback(result.ok ? "El proveedor fue eliminado." : result.error);
          if (result.ok) router.refresh();
        }),
    );
  }

  return (
    <section aria-label="Directorio de proveedores">
      <div className="personnel-toolbar">
        <div className="filter-bar" role="tablist" aria-label="Seleccionar organización">
          {organizations.map((item) => (
            <button
              key={item.organization.id}
              type="button"
              role="tab"
              aria-selected={item.organization.id === selected.organization.id}
              className={
                item.organization.id === selected.organization.id
                  ? "button-primary"
                  : "button-secondary"
              }
              onClick={() => {
                setSelectedId(item.organization.id);
                setQuery("");
                setFeedback("");
              }}
            >
              {item.organization.name} · {item.providers.length}
            </button>
          ))}
        </div>
        {selected.canManage ? (
          <button
            className="button-primary"
            type="button"
            onClick={() => setForm({ kind: "create" })}
          >
            + Añadir proveedor
          </button>
        ) : null}
      </div>
      <div className="search-row">
        <label className="field">
          <span>Buscar proveedor</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nombre, contacto, servicio o ejecutivo"
          />
        </label>
      </div>
      {feedback ? (
        <p className="success-banner" role="status">
          {feedback}
        </p>
      ) : null}
      <article className="panel">
        <span className="muted-label">Organización seleccionada</span>
        <h2>{selected.organization.name}</h2>
        <p>
          {visible.length} de {selected.providers.length} proveedores visibles
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Contacto</th>
                <th>Formal</th>
                <th>Servicio</th>
                <th>Ejecutivo / Productor</th>
                <th>Estado</th>
                {selected.canManage ? <th>Acciones</th> : null}
              </tr>
            </thead>
            <tbody>
              {visible.map((provider) => (
                <tr key={provider.id}>
                  <td>
                    <strong>{provider.name}</strong>
                    {provider.notes ? <small className="table-note">{provider.notes}</small> : null}
                  </td>
                  <td>{provider.contact || "—"}</td>
                  <td>
                    {provider.is_formal == null ? "Sin definir" : provider.is_formal ? "Sí" : "No"}
                  </td>
                  <td>{provider.service}</td>
                  <td>{provider.account_manager || "—"}</td>
                  <td>
                    <span className="asset-status operativo">
                      {provider.status === "active" ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  {selected.canManage ? (
                    <td>
                      <div className="personnel-actions">
                        <button
                          className="button-secondary"
                          type="button"
                          onClick={() => setForm({ kind: "edit", provider })}
                        >
                          Editar
                        </button>
                        <button
                          className="personnel-danger"
                          type="button"
                          disabled={pending}
                          onClick={() => remove(provider)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={selected.canManage ? 7 : 6}>
                    No hay proveedores que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </article>
      {form ? (
        <Dialog
          title={form.kind === "create" ? "Añadir proveedor" : "Editar proveedor"}
          close={() => setForm(null)}
        >
          <ProviderForm
            mode={form}
            organizationId={selected.organization.id}
            close={() => setForm(null)}
            saved={saved}
          />
        </Dialog>
      ) : null}
    </section>
  );
}
