import Link from "next/link";
import type { Permission } from "@/contracts/identity";
import { canView, href } from "@/lib/workspace/model";
import { Icon } from "./ui";

export function ConnectedHome({ permissions }: { permissions: Permission[] }) {
  return (
    <>
      <section className="surface" aria-labelledby="available-work-title">
        <div className="surface-heading">
          <div>
            <p className="section-kicker">TU ESPACIO DE TRABAJO</p>
            <h2 id="available-work-title">Encuentra lo que necesitas</h2>
          </div>
        </div>
        {canView("personnel", permissions) ? (
          <Link className="attention-row" href={href("personnel")}>
            <span className="attention-icon">
              <Icon name="users" />
            </span>
            <div>
              <strong>Directorio de personas</strong>
              <small>
                Busca a tu equipo por empresa, cargo o correo y contacta a la persona indicada.
              </small>
            </div>
            <Icon name="arrow" />
          </Link>
        ) : null}
        <Link className="attention-row" href={href("documents")}>
          <span className="attention-icon">
            <Icon name="book" />
          </span>
          <div>
            <strong>Guías y ayuda</strong>
            <small>Consulta cómo utilizar HERO CONTROL y entender el estado de cada recurso.</small>
          </div>
          <Icon name="arrow" />
        </Link>
      </section>
      <section className="surface" aria-labelledby="work-availability-title">
        <h2 id="work-availability-title">Tu seguimiento de trabajo</h2>
        <p>
          Los proyectos, solicitudes y aprobaciones todavía no están disponibles en este espacio.
        </p>
        <p className="subtle">
          Cuando estén conectados, aquí podrás consultar tus pendientes. Por ahora no podemos
          confirmar cuántos tienes.
        </p>
      </section>
    </>
  );
}
