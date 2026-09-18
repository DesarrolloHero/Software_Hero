import type { SupabaseClient } from "@supabase/supabase-js";

export async function recordAuthEvent(
  client: SupabaseClient,
  eventType: string,
  requestId: string,
  metadata: Record<string, unknown> = {},
) {
  const { error } = await client.rpc("record_auth_audit_event", {
    event_name: eventType,
    event_request_id: requestId,
    event_metadata: metadata,
  });
  if (error) console.error("Unable to persist auth audit event", { requestId, eventType });
}
