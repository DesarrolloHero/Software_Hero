"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Dialog, Field } from "@/components/workspace/ui";
import { PersonnelPermissionEditor } from "@/app/admin/permissions/permission-settings";
import type { PersonnelCreateInput, PersonnelUpdateInput } from "@/contracts/personnel";
import type { PersonnelDirectoryRow } from "./page";
import { createPersonnelAction, deletePersonnelAction, updatePersonnelAction } from "./actions";

type OrganizationDirectory = {
  organization: { id: string; name: string };
  personnel: PersonnelDirectoryRow[];
  canManage: boolean;
  canManageUsers: boolean;
};

type FormMode = { kind: "create" } | { kind: "edit"; person: PersonnelDirectoryRow } | null;

function value(fields: FormData, name: string) {
  return String(fields.get(name) ?? "").trim();
}

function optional(fields: FormData, name: string) {
  return value(fields, name) || null;
}

function PersonnelForm({
  mode,
  organizationId,
  close,
  saved,
  canManageUsers,
}: {
  mode: Exclude<FormMode, null>;
  organizationId: string;
  close: () => void;
  saved: (message?: string, warning?: boolean) => void;
  canManageUsers: boolean;
}) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const person = mode.kind === "edit" ? mode.person : null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const fields = new FormData(event.currentTarget);

    startTransition(() => {
      const request = person
        ? updatePersonnelAction({
            id: person.id,
            organizationId,
            employeeNumber: value(fields, "employeeNumber"),
            fullName: value(fields, "fullName"),
            clothingSize: optional(fields, "clothingSize"),
            jobTitle: value(fields, "jobTitle"),
            contractType: value(fields, "contractType"),
            hireDate: value(fields, "hireDate"),
            workEmail: value(fields, "workEmail"),
            employmentStatus: value(fields, "employmentStatus") as "active" | "inactive",
          } satisfies PersonnelUpdateInput)
        : createPersonnelAction({
            organizationId,
            employeeNumber: value(fields, "employeeNumber"),
            fullName: value(fields, "fullName"),
            documentNumber: value(fields, "documentNumber"),
            bloodType: optional(fields, "bloodType"),
            clothingSize: optional(fields, "clothingSize"),
            jobTitle: value(fields, "jobTitle"),
            baseSalary: Number(value(fields, "baseSalary")),
            transportAllowance: Number(value(fields, "transportAllowance")),
            contractType: value(fields, "contractType"),
            hireDate: value(fields, "hireDate"),
            birthDate: optional(fields, "birthDate"),
            homeAddress: value(fields, "homeAddress"),
            phone: value(fields, "phone"),
            workEmail: value(fields, "workEmail"),
            healthProvider: value(fields, "healthProvider"),
            occupationalRiskProvider: value(fields, "occupationalRiskProvider"),
            compensationFund: value(fields, "compensationFund"),
            pensionFund: value(fields, "pensionFund"),
            severanceFund: value(fields, "severanceFund"),
            terminationDate: optional(fields, "terminationDate"),
            employmentStatus: value(fields, "employmentStatus") as "active" | "inactive",
          } satisfies PersonnelCreateInput);

      void request.then((result) => {
        if (!result.ok) {
          setError(result.error);
          return;
        }
        saved(result.message, result.warning);
      });
    });
  }

  return (
    <form className="entry-form" onSubmit={submit}>
      {!person ? (
        <p className="subtle">
          Al crear un empleado activo, se enviará una invitación al correo laboral para activar su
          cuenta y acceder a HERO Control.
        </p>
      ) : null}
      <div className="form-grid">
        <Field label="Número de empleado">
          <input
            name="employeeNumber"
            required
            maxLength={50}
            defaultValue={person?.employee_number}
          />
        </Field>
        <Field label="Nombre completo">
          <input name="fullName" required maxLength={200} defaultValue={person?.full_name} />
        </Field>
      </div>

      {person && canManageUsers ? (
        <div className="personnel-access-settings">
          <strong>Acceso a HERO Control</strong>
          <PersonnelPermissionEditor organizationId={organizationId} email={person.work_email} />
        </div>
      ) : null}

      {!person ? (
        <div className="form-grid">
          <Field label="Documento">
            <input name="documentNumber" required maxLength={80} />
          </Field>
          <Field label="Tipo de sangre">
            <input name="bloodType" maxLength={20} placeholder="Ej. O+" />
          </Field>
        </div>
      ) : null}

      <div className="form-grid">
        <Field label="Cargo">
          <input name="jobTitle" required maxLength={160} defaultValue={person?.job_title} />
        </Field>
        <Field label="Talla">
          <input name="clothingSize" maxLength={30} defaultValue={person?.clothing_size ?? ""} />
        </Field>
      </div>

      <div className="form-grid">
        <Field label="Tipo de contrato">
          <input
            name="contractType"
            required
            maxLength={100}
            defaultValue={person?.contract_type}
          />
        </Field>
        <Field label="Fecha de ingreso">
          <input name="hireDate" type="date" required defaultValue={person?.hire_date} />
        </Field>
      </div>

      <div className="form-grid">
        <Field label="Correo laboral">
          <input
            name="workEmail"
            type="email"
            required
            maxLength={254}
            defaultValue={person?.work_email}
          />
        </Field>
        <Field label="Estado">
          <select name="employmentStatus" defaultValue={person?.employment_status ?? "active"}>
            <option value="active">Activo</option>
            <option value="inactive">Inactivo</option>
          </select>
        </Field>
      </div>

      {!person ? (
        <>
          <div className="form-grid">
            <Field label="Salario base">
              <input name="baseSalary" type="number" min="0" step="0.01" required />
            </Field>
            <Field label="Auxilio de transporte">
              <input
                name="transportAllowance"
                type="number"
                min="0"
                step="0.01"
                required
                defaultValue="0"
              />
            </Field>
          </div>
          <div className="form-grid">
            <Field label="Fecha de nacimiento">
              <input name="birthDate" type="date" />
            </Field>
            <Field label="Teléfono">
              <input name="phone" required maxLength={50} />
            </Field>
          </div>
          <Field label="Dirección">
            <input name="homeAddress" required maxLength={300} />
          </Field>
          <div className="form-grid">
            <Field label="EPS / salud">
              <input name="healthProvider" required maxLength={160} />
            </Field>
            <Field label="ARL">
              <input name="occupationalRiskProvider" required maxLength={160} />
            </Field>
          </div>
          <div className="form-grid">
            <Field label="Caja de compensación">
              <input name="compensationFund" required maxLength={160} />
            </Field>
            <Field label="Fondo de pensión">
              <input name="pensionFund" required maxLength={160} />
            </Field>
          </div>
          <div className="form-grid">
            <Field label="Fondo de cesantías">
              <input name="severanceFund" required maxLength={160} />
            </Field>
            <Field label="Fecha de retiro">
              <input name="terminationDate" type="date" />
            </Field>
          </div>
        </>
      ) : null}

      {error ? (
        <p className="error-banner" role="alert">
          {error}
        </p>
      ) : null}
      <div className="form-actions">
        <button type="button" className="button-secondary" onClick={close} disabled={pending}>
          Cancelar
        </button>
        <button type="submit" className="button-primary" disabled={pending}>
          {pending ? "Guardando…" : person ? "Guardar cambios" : "Añadir personal"}
        </button>
      </div>
    </form>
  );
}

export function PersonnelDirectory({
  organizations,
  initialOrganizationId,
}: {
  organizations: OrganizationDirectory[];
  initialOrganizationId?: string;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(
    organizations.some(({ organization }) => organization.id === initialOrganizationId)
      ? initialOrganizationId!
      : (organizations[0]?.organization.id ?? ""),
  );
  const [form, setForm] = useState<FormMode>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [feedback, setFeedback] = useState<{
    tone: "success" | "warning" | "error";
    message: string;
  } | null>(null);
  const [pending, startTransition] = useTransition();
  const selected =
    organizations.find(({ organization }) => organization.id === selectedId) ?? organizations[0];
  const normalizedQuery = query
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
  const visiblePeople = (selected?.personnel ?? []).filter((person) => {
    const searchText =
      `${person.employee_number} ${person.full_name} ${person.job_title} ${person.work_email}`
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("es");
    return (!status || person.employment_status === status) && searchText.includes(normalizedQuery);
  });

  if (!selected) {
    return (
      <section className="panel">
        <h2>Sin organizaciones disponibles</h2>
        <p>El usuario no tiene una membresía activa para consultar personal.</p>
      </section>
    );
  }

  function saved(message?: string, warning = false) {
    setForm(null);
    setFeedback({
      tone: warning ? "warning" : "success",
      message: message ?? "El registro se guardó correctamente.",
    });
    router.refresh();
  }

  function remove(person: PersonnelDirectoryRow) {
    if (!window.confirm(`¿Eliminar definitivamente a ${person.full_name}?`)) return;
    setFeedback(null);
    startTransition(() => {
      void deletePersonnelAction({ id: person.id, organizationId: selected.organization.id }).then(
        (result) => {
          setFeedback(
            result.ok
              ? { tone: "success", message: "El registro fue eliminado." }
              : { tone: "error", message: result.error },
          );
          if (result.ok) router.refresh();
        },
      );
    });
  }

  return (
    <section className="personnel-directory" aria-label="Directorio de personal">
      <div className="personnel-toolbar">
        <div className="filter-bar" role="group" aria-label="Seleccionar organización">
          {organizations.map(({ organization, personnel }) => {
            const isSelected = organization.id === selected.organization.id;
            return (
              <button
                className={isSelected ? "button-primary" : "button-secondary"}
                key={organization.id}
                type="button"
                aria-pressed={isSelected}
                aria-controls="personnel-directory-table"
                onClick={() => {
                  setSelectedId(organization.id);
                  setFeedback(null);
                  setQuery("");
                  setStatus("");
                  setForm(null);
                }}
              >
                {organization.name} · {personnel.length}
              </button>
            );
          })}
        </div>
        {selected.canManage ? (
          <button
            className="button-primary"
            type="button"
            onClick={() => setForm({ kind: "create" })}
          >
            + Añadir personal
          </button>
        ) : null}
      </div>

      {feedback ? (
        <p
          className={`${feedback.tone}-banner`}
          role={feedback.tone === "error" ? "alert" : "status"}
        >
          {feedback.message}
        </p>
      ) : null}

      <article
        className="surface"
        id="personnel-directory-table"
        aria-label={`Personal de ${selected.organization.name}`}
      >
        <span className="muted-label">Organización seleccionada</span>
        <h2>{selected.organization.name}</h2>
        <div className="filter-bar">
          <Field label="Buscar en el directorio">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nombre, cargo, correo o número"
            />
          </Field>
          <Field label="Estado laboral">
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">Todos los estados</option>
              <option value="active">Activo</option>
              <option value="inactive">Inactivo</option>
            </select>
          </Field>
          {query || status ? (
            <button
              type="button"
              className="button-secondary"
              onClick={() => {
                setQuery("");
                setStatus("");
              }}
            >
              Limpiar filtros
            </button>
          ) : null}
        </div>
        <p role="status">
          {visiblePeople.length} de {selected.personnel.length} registros disponibles
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>N.º</th>
                <th>Nombre</th>
                <th>Cargo</th>
                <th>Contrato</th>
                <th>Correo</th>
                <th>Estado</th>
                {selected.canManage ? <th>Acciones</th> : null}
              </tr>
            </thead>
            <tbody>
              {visiblePeople.map((person) => (
                <tr key={person.id}>
                  <td>{person.employee_number}</td>
                  <td>
                    <strong>{person.full_name}</strong>
                  </td>
                  <td>{person.job_title}</td>
                  <td>{person.contract_type}</td>
                  <td>
                    <a
                      className="text-link"
                      href={`mailto:${encodeURIComponent(person.work_email)}`}
                    >
                      {person.work_email}
                    </a>
                  </td>
                  <td>
                    <span
                      className={`status-badge ${person.employment_status === "active" ? "status-healthy" : "status-unknown"}`}
                    >
                      {person.employment_status === "active" ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  {selected.canManage ? (
                    <td>
                      <div className="personnel-actions">
                        <button
                          className="button-secondary"
                          type="button"
                          onClick={() => setForm({ kind: "edit", person })}
                        >
                          Editar
                        </button>
                        <button
                          className="personnel-danger"
                          type="button"
                          disabled={pending}
                          onClick={() => remove(person)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
              {visiblePeople.length === 0 ? (
                <tr>
                  <td colSpan={selected.canManage ? 7 : 6}>
                    {selected.personnel.length === 0
                      ? "Todavía no hay registros para esta organización."
                      : "No encontramos personas con esos filtros."}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </article>

      {form ? (
        <Dialog
          title={form.kind === "create" ? "Añadir personal" : "Editar personal"}
          close={() => setForm(null)}
        >
          <PersonnelForm
            mode={form}
            organizationId={selected.organization.id}
            close={() => setForm(null)}
            saved={saved}
            canManageUsers={selected.canManageUsers}
          />
        </Dialog>
      ) : null}
    </section>
  );
}
