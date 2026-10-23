import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const sql = await readFile(
  new URL("../../../supabase/migrations/202610230001_employee_workspace.sql", import.meta.url),
  "utf8",
);

describe("employee workspace migration", () => {
  it("links personnel identities by work email without replacing owner memberships", () => {
    expect(sql).toContain("lower(trim(work_email))=lower(trim(target_email))");
    expect(sql).toContain("on conflict(user_id,organization_id) do nothing");
  });
  it("restricts employee task changes to the dedicated RPC", () => {
    expect(sql).toContain("function public.update_my_task");
    expect(sql).toContain("is_task_assignee(target_task_id)");
    expect(sql).not.toContain("grant update on public.work_tasks to authenticated");
  });
  it("indexes assignment and notification policy lookups", () => {
    expect(sql).toContain("work_task_assignees_user_idx");
    expect(sql).toContain("calendar_assignees_user_idx");
    expect(sql).toContain("notifications_user_unread_idx");
  });
});
