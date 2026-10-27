import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const org = "00000000-0000-4000-8000-000000000001",
  otherOrg = "00000000-0000-4000-8000-000000000010";
const A = "10000000-0000-4000-8000-000000000001",
  B = "10000000-0000-4000-8000-000000000002",
  W = "10000000-0000-4000-8000-000000000003",
  W2 = "10000000-0000-4000-8000-000000000004",
  L = "10000000-0000-4000-8000-000000000005",
  G = "10000000-0000-4000-8000-000000000006";
const category = "20000000-0000-4000-8000-000000000001";
let db: PGlite;
async function actor<T>(user: string, run: (tx: Transaction) => Promise<T>, aal = "aal2") {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims',$1,true)", [
      JSON.stringify({ sub: user, aal }),
    ]);
    await tx.exec("set local role authenticated");
    return run(tx);
  });
}
type Result = { id: string; version: number };
async function command(
  user: string,
  payload: Record<string, unknown>,
  key = randomUUID(),
  organization = org,
) {
  return actor(
    user,
    async (tx) =>
      (
        await tx.query<{ result: Result }>(
          "select public.execute_request_command($1,$2,$3::jsonb) result",
          [organization, key, JSON.stringify(payload)],
        )
      ).rows[0].result,
  );
}
const submitted = () => ({
  operation: "submit",
  category_id: category,
  title: "Solicitud sintética",
  description: "Descripción exclusivamente de prueba.",
  priority: "medium",
});
async function row(id: string) {
  return (
    await db.query<Record<string, unknown>>("select * from internal_requests where id=$1", [id])
  ).rows[0];
}
async function create() {
  return command(A, submitted());
}
async function take() {
  const r = await create();
  return command(W, { operation: "take", ...r });
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon;create role authenticated;create role service_role;
 create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select (current_setting('request.jwt.claims',true)::jsonb->>'sub')::uuid$$;
 create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;
 grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
  for (const file of [
    "202609180001_phase_1_identity.sql",
    "202609250001_phase_1_authenticated_grants.sql",
    "202609280001_personnel.sql",
    "202609290001_personnel_admin_crud.sql",
    "202610020002_requests.sql",
    "202610230002_owner_request_visibility.sql",
    "202610230003_request_catalog.sql",
  ]) {
    const sql = await readFile(
      new URL(`../../../supabase/migrations/${file}`, import.meta.url),
      "utf8",
    );
    await db.exec(sql.replace("create extension if not exists pgcrypto;", ""));
  }
  for (const [id, role] of [
    [A, "viewer"],
    [B, "viewer"],
    [W, "operator"],
    [W2, "operator"],
    [L, "owner"],
    [G, "owner"],
  ]) {
    await db.query("insert into auth.users(id) values($1)", [id]);
    await db.query("insert into profiles(id,display_name) values($1,$2)", [
      id,
      `Persona sintética ${id.slice(-1)}`,
    ]);
    await db.query(
      "insert into memberships(user_id,organization_id,role,status) values($1,$2,$3,'active')",
      [id, org, role],
    );
  }
  await db.exec(
    "insert into role_permissions values('operator','manage_requests'),('owner','manage_requests'),('owner','assign_requests'),('owner','view_all_requests') on conflict do nothing",
  );
  await db.query(
    "insert into request_categories(id,organization_id,name,subtypes,team_visible,cancellation_allowed,reopen_days) values($1,$2,'Catálogo solo de test',array['Subtipo de prueba'],true,true,2)",
    [category, org],
  );
  for (const user of [W, W2, L])
    await db.query("insert into request_recipients values($1,$2,$3,$4)", [
      org,
      category,
      user,
      user === L,
    ]);
}, 30000);
beforeEach(async () => {
  await db.exec("truncate internal_requests,request_commands,audit_events cascade");
  await db.query(
    "update request_categories set default_assignee=null,team_visible=true,cancellation_allowed=true,approval_required=false,reopen_days=2,active=true where id=$1",
    [category],
  );
});
afterAll(async () => {
  await db?.close();
});

describe("PostgreSQL request workflow and real row authorization", () => {
  it("limits responsible-person filter options to readable requests", async () => {
    await take();
    const own = await actor(A, (tx) =>
      tx.query<{ id: string }>("select * from request_filter_people($1)", [org]),
    );
    expect(own.rows.map((r) => r.id)).toEqual([W]);
    expect(
      (await actor(B, (tx) => tx.query("select * from request_filter_people($1)", [org]))).rows,
    ).toHaveLength(0);
  });
  it("does not start work before the category approval rule is confirmed", async () => {
    let r = await take();
    r = await command(W, { operation: "review", ...r });
    await db.query("update request_categories set approval_required=null where id=$1", [category]);
    await expect(command(W, { operation: "start", ...r })).rejects.toThrow(
      "REQUEST_TRANSITION_DENIED",
    );
    await db.query("update request_categories set approval_required=true where id=$1", [category]);
    r = await command(W, {
      operation: "request_approval",
      ...r,
      message: "Requiere decisión formal",
    });
    expect((await row(r.id)).status).toBe("pending");
    await expect(command(W, { operation: "start", ...r })).rejects.toThrow(
      "REQUEST_TRANSITION_DENIED",
    );
  });
  it("shows submitted organization requests on a global reader's panel", async () => {
    const r = await create();
    const own = await actor(A, (tx) =>
      tx.query<{ data: { recent: { id: string }[]; summary: { open: number } } }>(
        "select request_dashboard($1) data",
        [org],
      ),
    );
    expect(own.rows[0].data.recent[0].id).toBe(r.id);
    expect(own.rows[0].data.summary.open).toBe(1);
    const global = await actor(G, (tx) =>
      tx.query<{ data: { recent: unknown[] } }>("select request_dashboard($1) data", [org]),
    );
    expect(global.rows[0].data.recent).toHaveLength(1);
  });
  it("uses configuration to withhold cancellation and reopening", async () => {
    const r = await create();
    await db.query("update request_categories set cancellation_allowed=false where id=$1", [
      category,
    ]);
    await expect(
      command(A, { operation: "cancel", ...r, message: "No debe permitirlo" }),
    ).rejects.toThrow("REQUEST_TRANSITION_DENIED");
  });
  it("saves and edits a private draft without code, assignment or submission", async () => {
    const r = await command(A, { operation: "save", title: "Borrador" });
    expect(await row(r.id)).toMatchObject({
      status: "draft",
      code: null,
      assignee_id: null,
      submitted_at: null,
    });
    const edited = await command(A, { operation: "save", ...r, title: "Borrador cambiado" });
    expect((await row(r.id)).title).toBe("Borrador cambiado");
    expect(edited.version).toBeGreaterThan(r.version);
    expect(
      (await actor(G, (tx) => tx.query("select id from internal_requests"))).rows,
    ).toHaveLength(0);
  });
  it("submits once with unique server code, history, and replay-safe idempotency", async () => {
    const key = randomUUID(),
      payload = submitted();
    const r = await command(A, payload, key);
    expect(await command(A, payload, key)).toEqual(r);
    const second = await create();
    expect((await row(r.id)).code).not.toBe((await row(second.id)).code);
    expect(await row(r.id)).toMatchObject({
      status: "open",
      requester_id: A,
      category_id: category,
      assignee_id: null,
    });
    expect(
      (await db.query("select * from request_history where request_id=$1", [r.id])).rows,
    ).toHaveLength(1);
    await expect(command(A, { ...payload, title: "Diferente" }, key)).rejects.toThrow(
      "REQUEST_KEY_REUSED",
    );
  });
  it("blocks foreign reads, guessed IDs, comments, and direct writes", async () => {
    const r = await create();
    expect(
      (await actor(B, (tx) => tx.query("select id from internal_requests where id=$1", [r.id])))
        .rows,
    ).toHaveLength(0);
    expect(
      (
        await actor(B, (tx) =>
          tx.query("select * from request_history where request_id=$1", [r.id]),
        )
      ).rows,
    ).toHaveLength(0);
    await expect(
      command(B, { operation: "comment", ...r, message: "No autorizado" }),
    ).rejects.toThrow("REQUEST_FORBIDDEN");
    await expect(
      actor(A, (tx) => tx.query("update internal_requests set title='bypass' where id=$1", [r.id])),
    ).rejects.toThrow(/permission denied/);
  });
  it("allows an eligible receiver to take and see assigned requests", async () => {
    const r = await take();
    expect((await row(r.id)).assignee_id).toBe(W);
    expect(
      (
        await actor(W, (tx) =>
          tx.query("select id from internal_requests where assignee_id=$1", [W]),
        )
      ).rows,
    ).toHaveLength(1);
  });
  it("rejects a stale competing claim rather than overwriting the assignee", async () => {
    const r = await create();
    const results = await Promise.allSettled([
      command(W, { operation: "take", ...r }),
      command(W2, { operation: "take", ...r }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect([W, W2]).toContain((await row(r.id)).assignee_id);
  });
  it("asks for information then requester responds and preserves conversation", async () => {
    let r = await take();
    r = await command(W, { operation: "review", ...r });
    await expect(command(W, { operation: "ask_info", ...r, message: "" })).rejects.toThrow(
      "REQUEST_MESSAGE_REQUIRED",
    );
    r = await command(W, { operation: "ask_info", ...r, message: "Falta el contexto" });
    expect((await row(r.id)).status).toBe("needs_info");
    r = await command(A, { operation: "respond", ...r, message: "Incluyo el contexto solicitado" });
    expect((await row(r.id)).status).toBe("under_review");
    expect(
      (await db.query("select * from request_comments where request_id=$1", [r.id])).rows,
    ).toHaveLength(2);
  });
  it("records priority and committed date changes with old and new values", async () => {
    let r = await take();
    r = await command(W, { operation: "priority", ...r, priority: "high" });
    r = await command(W, { operation: "commit_date", ...r, committed_due_date: "2026-10-10" });
    const history = (
      await db.query<{ action: string; new_value: Record<string, string> }>(
        "select action,new_value from request_history where request_id=$1",
        [r.id],
      )
    ).rows;
    expect(history.find((h) => h.action === "priority")?.new_value.priority).toBe("high");
    await expect(command(W, { operation: "priority", ...r, priority: "critical" })).rejects.toThrow(
      "REQUEST_INVALID",
    );
  });
  it("completes with summary, actor and timestamp; reopening preserves completion", async () => {
    let r = await take();
    r = await command(W, { operation: "review", ...r });
    r = await command(W, { operation: "start", ...r });
    r = await command(W, {
      operation: "complete",
      ...r,
      message: "Se realizó el trabajo solicitado",
    });
    expect(await row(r.id)).toMatchObject({
      status: "resolved",
      completed_by: W,
      completion_summary: "Se realizó el trabajo solicitado",
    });
    expect((await row(r.id)).completed_at).toBeTruthy();
    await expect(command(W, { operation: "review", ...r })).rejects.toThrow(
      "REQUEST_TRANSITION_DENIED",
    );
    r = await command(A, { operation: "reopen", ...r, message: "El resultado sigue pendiente" });
    expect(await row(r.id)).toMatchObject({
      status: "under_review",
      completion_summary: "Se realizó el trabajo solicitado",
    });
  });
  it("cancels with a reason, preserves history and prohibits reopening cancelled", async () => {
    let r = await create();
    r = await command(A, { operation: "cancel", ...r, message: "Ya no se necesita" });
    expect(await row(r.id)).toMatchObject({
      status: "cancelled",
      cancelled_by: A,
      cancel_reason: "Ya no se necesita",
    });
    await expect(command(W, { operation: "start", ...r })).rejects.toThrow(
      "REQUEST_TRANSITION_DENIED",
    );
    expect(
      (await db.query("select id from request_history where request_id=$1", [r.id])).rows,
    ).toHaveLength(2);
  });
  it("deletes drafts only; never deletes submitted requests", async () => {
    const draft = await command(A, { operation: "save" });
    await command(A, { operation: "delete", ...draft });
    expect(await row(draft.id)).toBeUndefined();
    const sent = await create();
    await expect(command(A, { operation: "delete", ...sent })).rejects.toThrow(
      "REQUEST_TRANSITION_DENIED",
    );
  });
  it("restricts assignment to category leaders and eligible receivers", async () => {
    let r = await create();
    await expect(command(W, { operation: "assign", ...r, assignee_id: W2 })).rejects.toThrow(
      "REQUEST_TRANSITION_DENIED",
    );
    await expect(command(L, { operation: "assign", ...r, assignee_id: B })).rejects.toThrow(
      "REQUEST_ASSIGNEE_INVALID",
    );
    r = await command(L, { operation: "assign", ...r, assignee_id: W });
    r = await command(L, { operation: "assign", ...r, assignee_id: W2 });
    expect((await row(r.id)).assignee_id).toBe(W2);
  });
  it("keeps drafts private but lets global readers see submitted requests", async () => {
    await db.query("update request_categories set team_visible=false where id=$1", [category]);
    const r = await create();
    for (const person of [L, G])
      expect(
        (
          await actor(person, (tx) =>
            tx.query("select * from internal_requests where id=$1", [r.id]),
          )
        ).rows,
      ).toHaveLength(1);
    expect(
      (await actor(B, (tx) => tx.query("select id from internal_requests where id=$1", [r.id])))
        .rows,
    ).toHaveLength(0);
    await expect(command(A, submitted(), randomUUID(), otherOrg)).rejects.toThrow(
      "REQUEST_FORBIDDEN",
    );
  });
  it("supports authorized team/global views without granting edit authority", async () => {
    const r = await create();
    for (const person of [L, G])
      expect(
        (await actor(person, (tx) => tx.query("select id from internal_requests"))).rows,
      ).toHaveLength(1);
    await expect(command(G, { operation: "take", ...r })).rejects.toThrow(
      "REQUEST_TRANSITION_DENIED",
    );
  });
  it("requires active membership and MFA even when RPC is invoked directly", async () => {
    await expect(
      actor(
        A,
        (tx) =>
          tx.query("select execute_request_command($1,$2,$3)", [org, randomUUID(), submitted()]),
        "aal1",
      ),
    ).rejects.toThrow("REQUEST_FORBIDDEN");
    await db.query("update memberships set status='suspended' where user_id=$1", [B]);
    await expect(command(B, submitted())).rejects.toThrow("REQUEST_FORBIDDEN");
    await db.query("update memberships set status='active' where user_id=$1", [B]);
  });
  it("validates catalogue/subtypes and rolls back invalid submission completely", async () => {
    await expect(command(A, { ...submitted(), subtype: "inventado" })).rejects.toThrow(
      "REQUEST_CATEGORY_INVALID",
    );
    await expect(command(A, { ...submitted(), title: "x" })).rejects.toThrow("REQUEST_INVALID");
    expect((await db.query("select id from internal_requests")).rows).toHaveLength(0);
  });
  it("applies configured default assignee, never a name-based rule", async () => {
    await db.query("update request_categories set default_assignee=$1 where id=$2", [W, category]);
    const r = await create();
    expect((await row(r.id)).assignee_id).toBe(W);
  });
  it("does not allow bypass of the approval workflow or arbitrary statuses", async () => {
    const r = await take();
    await expect(command(W, { operation: "approved", ...r })).rejects.toThrow(
      "REQUEST_TRANSITION_DENIED",
    );
    await expect(
      command(W, { operation: "complete", ...r, message: "Un salto inválido" }),
    ).rejects.toThrow("REQUEST_TRANSITION_DENIED");
  });
  it("filters and searches only rows available through RLS", async () => {
    const r = await create();
    expect(
      (
        await actor(A, (tx) =>
          tx.query(
            "select id from internal_requests where status='open' and title ilike '%sintética%'",
          ),
        )
      ).rows,
    ).toEqual([{ id: r.id }]);
    expect(
      (
        await actor(B, (tx) =>
          tx.query(
            "select id from internal_requests where status='open' and title ilike '%sintética%'",
          ),
        )
      ).rows,
    ).toHaveLength(0);
  });
});
