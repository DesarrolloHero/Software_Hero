"use client";

import { useState } from "react";
import type { PersonnelDirectoryRow } from "./page";

type OrganizationDirectory = {
  organization: { id: string; name: string };
  personnel: PersonnelDirectoryRow[];
};

export function PersonnelDirectory({ organizations }: { organizations: OrganizationDirectory[] }) {
  const [selectedId, setSelectedId] = useState(organizations[0]?.organization.id ?? "");
  const selected =
    organizations.find(({ organization }) => organization.id === selectedId) ?? organizations[0];

  if (!selected) {
    return (
      <section className="panel">
        <h2>Sin organizaciones disponibles</h2>
        <p>El usuario no tiene una membresía activa para consultar personal.</p>
      </section>
    );
  }

  return (
    <section aria-label="Directorio de personal">
      <div className="filter-bar" role="tablist" aria-label="Seleccionar organización">
        {organizations.map(({ organization, personnel }) => {
          const isSelected = organization.id === selected.organization.id;
          return (
            <button
              className={isSelected ? "button-primary" : "button-secondary"}
              key={organization.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls="personnel-directory-table"
              onClick={() => setSelectedId(organization.id)}
            >
              {organization.name} · {personnel.length}
            </button>
          );
        })}
      </div>

      <article className="panel" id="personnel-directory-table" role="tabpanel">
        <span className="muted-label">Organización seleccionada</span>
        <h2>{selected.organization.name}</h2>
        <p>{selected.personnel.length} registros activos visibles</p>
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
              </tr>
            </thead>
            <tbody>
              {selected.personnel.map((person) => (
                <tr key={person.id}>
                  <td>{person.employee_number}</td>
                  <td>
                    <strong>{person.full_name}</strong>
                  </td>
                  <td>{person.job_title}</td>
                  <td>{person.contract_type}</td>
                  <td>{person.work_email}</td>
                  <td>
                    <span className="asset-status operativo">
                      {person.employment_status === "active" ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                </tr>
              ))}
              {selected.personnel.length === 0 ? (
                <tr>
                  <td colSpan={6}>Todavía no hay registros importados para esta organización.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}
