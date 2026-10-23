import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { dashboardFixture } from "../../src/test/dashboard-fixture";
import type { DashboardData } from "../../src/lib/dashboard/model";
import { DashboardScreen } from "../../src/components/dashboard/screen";
import "../../src/app/globals.css";
import "../../src/app/workspace.css";
import "../../src/app/dashboard/dashboard.css";
function Preview() {
  const [scenario, setScenario] = useState("pending");
  const [data, setData] = useState<DashboardData | null>(null);
  useEffect(() => {
    let active = true;
    void dashboardFixture(scenario).then((value) => {
      if (active) setData(value);
    });
    return () => {
      active = false;
    };
  }, [scenario]);
  return (
    <>
      <div
        style={{
          padding: 12,
          background: "#573500",
          color: "white",
          position: "relative",
          zIndex: 60,
        }}
      >
        DEMO DATA · Prueba aislada de componentes, sin sesión ni datos reales.{" "}
        <label>
          Escenario{" "}
          <select value={scenario} onChange={(event) => setScenario(event.target.value)}>
            {["pending", "empty", "approver", "technical", "global", "error", "other-user"].map(
              (value) => (
                <option key={value}>{value}</option>
              ),
            )}
          </select>
        </label>
      </div>
      {data ? <DashboardScreen key={data.context.scopeKey} data={data} /> : <p>Cargando prueba…</p>}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Preview />);
