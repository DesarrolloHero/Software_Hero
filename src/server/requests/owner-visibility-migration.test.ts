import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const sql = await readFile(
  new URL(
    "../../../supabase/migrations/202610230002_owner_request_visibility.sql",
    import.meta.url,
  ),
  "utf8",
);

describe("owner request visibility migration", () => {
  it("allows global request readers to see submitted requests without team visibility", () => {
    expect(sql).toContain("has_organization_permission(r.organization_id,'view_all_requests')");
    expect(sql).toContain("r.status<>'draft'");
    expect(sql).not.toContain(
      "r.team_visible and (\n            public.has_organization_permission",
    );
  });

  it("includes organization requests in the owner dashboard", () => {
    expect(sql).toContain("can_view_all := public.has_organization_permission");
    expect(sql).toContain("can_view_all or requester_id=auth.uid()");
  });
});
