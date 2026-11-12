"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type FormEvent } from "react";
import { Dialog, Field } from "@/components/workspace/ui";
import type { ClientCreateInput, ClientUpdateInput } from "@/contracts/client";
import type { ClientRow } from "./page";
import { archiveClientAction, createClientAction, updateClientAction } from "./actions";

type Directory = {
  organization: { id: string; name: string };
  clients: ClientRow[];
  canManage: boolean;
};
type FormMode = { kind: "create" } | { kind: "edit"; client: ClientRow } | null;
const value = (data: FormData, name: string) => String(data.get(name) ?? "").trim();
const optional = (data: FormData, name: string) => value(data, name) || null;

function ClientForm({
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
  const client = mode.kind === "edit" ? mode.client : null;
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    const input = {
      organizationId,
      classificationOne: optional(data, "classificationOne"),
      classificationTwo: optional(data, "classificationTwo"),
      name: value(data, "name"),
      identification: optional(data, "identification"),
      address: optional(data, "address"),
      phones: optional(data, "phones"),
      city: optional(data, "city"),
      status: value(data, "status") as "active" | "inactive",
    } satisfies ClientCreateInput;
    startTransition(() => {
      const request = client
        ? updateClientAction({ ...input, id: client.id } satisfies ClientUpdateInput)
        : createClientAction(input);
      void request.then((result) => (result.ok ? saved() : setError(result.error)));
    });
  }
  return (
    <form className="entry-form" onSubmit={submit}>
      <div className="form-grid">
        <Field label="Nombre / razón social">
          <input name="name" required maxLength={240} defaultValue={client?.name} />
        </Field>
        <Field label="Identificación">
          <input
            name="identification"
            maxLength={120}
            defaultValue={client?.identification ?? ""}
          />
        </Field>
      </div>
      <div className="form-grid">
        <Field label="Teléfonos">
          <input name="phones" maxLength={160} defaultValue={client?.phones ?? ""} />
        </Field>
        <Field label="Ciudad">
          <input name="city" maxLength={160} defaultValue={client?.city ?? ""} />
        </Field>
      </div>
      <Field label="Dirección">
        <input name="address" maxLength={300} defaultValue={client?.address ?? ""} />
      </Field>
      <div className="form-grid">
        <Field label="Clasificación 1">
          <input
            name="classificationOne"
            maxLength={160}
            defaultValue={client?.classification_one ?? ""}
          />
        </Field>
        <Field label="Clasificación 2">
          <input
            name="classificationTwo"
            maxLength={160}
            defaultValue={client?.classification_two ?? ""}
          />
        </Field>
      </div>
      <Field label="Estado">
        <select name="status" defaultValue={client?.status ?? "active"}>
          <option value="active">Activo</option>
          <option value="inactive">Inactivo</option>
        </select>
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
          {pending ? "Guardando…" : client ? "Guardar cambios" : "Añadir cliente"}
        </button>
      </div>
    </form>
  );
}

export function ClientDirectory({ organizations }: { organizations: Directory[] }) {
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
    if (!needle || !selected) return selected?.clients ?? [];
    return selected.clients.filter((item) =>
      [item.name, item.identification, item.city, item.phones, item.address].some((value) =>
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
    setFeedback("El cliente se guardó correctamente.");
    router.refresh();
  }
  function archive(item: ClientRow) {
    if (!window.confirm(`¿Archivar a ${item.name}? Podrás reactivarlo editando su estado.`)) return;
    startTransition(
      () =>
        void archiveClientAction({ id: item.id, organizationId: selected.organization.id }).then(
          (result) => {
            setFeedback(result.ok ? "El cliente fue archivado." : result.error);
            if (result.ok) router.refresh();
          },
        ),
    );
  }
  return (
    <section aria-label="Directorio de clientes">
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
              }}
            >
              {item.organization.name} · {item.clients.length}
            </button>
          ))}
        </div>
        {selected.canManage ? (
          <button
            className="button-primary"
            type="button"
            onClick={() => setForm({ kind: "create" })}
          >
            + Añadir cliente
          </button>
        ) : null}
      </div>
      <div className="search-row">
        <label className="field">
          <span>Buscar cliente</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nombre, identificación, ciudad o teléfono"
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
          {visible.length} de {selected.clients.length} clientes visibles
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Identificación</th>
                <th>Contacto</th>
                <th>Ciudad</th>
                <th>Estado</th>
                {selected.canManage ? <th>Acciones</th> : null}
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                    {item.address ? <small>{item.address}</small> : null}
                  </td>
                  <td>{item.identification || "—"}</td>
                  <td>{item.phones || "—"}</td>
                  <td>{item.city || "—"}</td>
                  <td>
                    <span
                      className={`asset-status ${item.status === "active" ? "operativo" : "pendiente"}`}
                    >
                      {item.status === "active" ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  {selected.canManage ? (
                    <td>
                      <div className="personnel-actions">
                        <button
                          className="button-secondary"
                          type="button"
                          onClick={() => setForm({ kind: "edit", client: item })}
                        >
                          Editar
                        </button>
                        <button
                          className="personnel-danger"
                          type="button"
                          disabled={pending || item.status === "inactive"}
                          onClick={() => archive(item)}
                        >
                          Archivar
                        </button>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
              {!visible.length ? (
                <tr>
                  <td colSpan={selected.canManage ? 6 : 5}>
                    No hay clientes que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </article>
      {form ? (
        <Dialog
          title={form.kind === "create" ? "Añadir cliente" : "Editar cliente"}
          close={() => setForm(null)}
        >
          <ClientForm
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
