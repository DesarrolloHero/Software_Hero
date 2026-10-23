import Link from "next/link";
import { requireEffectivePermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { createEventAction, createTaskAction } from "./actions";
import "../../my-work/work.css";

export default async function WorkAdministrationPage() {
  const { identity, effective } = await requireEffectivePermission("manage_work");
  const membership = identity.memberships.find((item) => item.id === effective.membershipId);
  if (!membership) throw new Error("Active membership not found");
  const client = await createSupabaseServerClient();
  const { data: people, error } = await client.rpc("work_people", {
    org: membership.organization.id,
  });
  if (error) throw new Error("Employee directory unavailable");
  return (
    <main className="work-shell">
      <header className="work-header">
        <div>
          <p className="eyebrow">OWNER / ASIGNACIONES</p>
          <h1>Trabajo del equipo</h1>
          <p>{membership.organization.name}</p>
        </div>
        <Link href="/dashboard">Volver al panel</Link>
      </header>
      <div className="work-grid">
        <section className="work-card">
          <h2>Asignar tarea</h2>
          <form action={createTaskAction} className="entry-form">
            <input type="hidden" name="organizationId" value={membership.organization.id} />
            <label>
              Título
              <input name="title" required minLength={3} />
            </label>
            <label>
              Descripción
              <textarea name="description" rows={4} />
            </label>
            <label>
              Prioridad
              <select name="priority">
                <option value="low">Baja</option>
                <option value="medium">Media</option>
                <option value="high">Alta</option>
              </select>
            </label>
            <label>
              Vencimiento
              <input name="dueAt" type="datetime-local" required />
            </label>
            <label>
              Responsable
              <select name="assignee" required>
                {(people ?? []).map((person: { user_id: string; full_name: string }) => (
                  <option key={person.user_id} value={person.user_id}>
                    {person.full_name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit">Asignar tarea</button>
          </form>
        </section>
        <section className="work-card">
          <h2>Programar evento</h2>
          <form action={createEventAction} className="entry-form">
            <input type="hidden" name="organizationId" value={membership.organization.id} />
            <label>
              Título
              <input name="title" required minLength={3} />
            </label>
            <label>
              Descripción
              <textarea name="description" rows={3} />
            </label>
            <label>
              Inicio
              <input name="startsAt" type="datetime-local" required />
            </label>
            <label>
              Fin
              <input name="endsAt" type="datetime-local" required />
            </label>
            <label>
              Ubicación
              <input name="location" />
            </label>
            <label>
              Participante
              <select name="assignee" required>
                {(people ?? []).map((person: { user_id: string; full_name: string }) => (
                  <option key={person.user_id} value={person.user_id}>
                    {person.full_name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit">Programar evento</button>
          </form>
        </section>
      </div>
    </main>
  );
}
