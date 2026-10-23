import { createRoot } from "react-dom/client";
import { RequestsScreen } from "../../src/components/requests/screen";
import { requestsFixture, requestTestUser } from "../../src/test/requests-fixture";
import "../../src/app/globals.css";
import "../../src/app/workspace.css";
import "../../src/components/requests/requests.css";
const params = Object.fromEntries(new URLSearchParams(location.search));
const scenario = params.scenario ?? "list";
createRoot(document.getElementById("root")!).render(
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
      DEMO DATA · Prueba visual aislada. Sin sesión ni persistencia real.{" "}
      <form action="/">
        <label>
          Escenario{" "}
          <select
            name="scenario"
            defaultValue={scenario}
            onChange={(e) => {
              e.currentTarget.form?.requestSubmit();
            }}
          >
            {[
              "list",
              "empty",
              "detail",
              "draft",
              "leader",
              "global",
              "unavailable",
              "error",
              "catalog-empty",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </form>
    </div>
    <RequestsScreen
      data={requestsFixture(scenario, params)}
      params={params}
      user={requestTestUser}
    />
  </>,
);
