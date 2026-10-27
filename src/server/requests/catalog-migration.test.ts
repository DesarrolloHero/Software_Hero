import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const sql = await readFile(
  new URL("../../../supabase/migrations/202610230003_request_catalog.sql", import.meta.url),
  "utf8",
);

describe("request catalog migration", () => {
  it("grants the owner the complete request workflow", () => {
    for (const permission of ["manage_requests", "assign_requests", "view_all_requests"])
      expect(sql).toContain(`('owner', '${permission}')`);
  });

  it("creates an idempotent catalog and routes categories to active owners", () => {
    expect(sql).toContain("on conflict (organization_id, name) do update");
    expect(sql).toContain("membership.role = 'owner'");
    expect(sql).toContain("set default_assignee = (");
  });
});
