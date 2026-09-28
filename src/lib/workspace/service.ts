import { demoData } from "./fixtures";
import { workspaceSchema, type WorkspaceData } from "./model";

export interface WorkspaceService {
  load(): WorkspaceData;
  save(data: WorkspaceData): void;
}
// Separate adapter, no invented API calls. Session storage contains demo work only.
export function createDemoService(
  scope: string,
  storage: Pick<Storage, "getItem" | "setItem">,
): WorkspaceService {
  const key = `hero-workspace-demo-v1:${scope}`;
  return {
    load() {
      const raw = storage.getItem(key);
      if (!raw) return demoData();
      const parsed = workspaceSchema.safeParse(JSON.parse(raw));
      if (!parsed.success)
        throw new Error("La demostración guardada no es compatible. Reiníciala para continuar.");
      return parsed.data;
    },
    save(data) {
      storage.setItem(key, JSON.stringify(workspaceSchema.parse(data)));
    },
  };
}
