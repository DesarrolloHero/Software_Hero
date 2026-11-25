"use client";

import type { ReactNode } from "react";

/** Formulario GET de filtros. Valida rangos y permite combinar criterios antes de buscar. */
export function SearchForm({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <form
      method="get"
      action="/quotes"
      className={className}
      onSubmit={(event) => {
        const form = event.currentTarget;
        const pairs = [
          ["desde", "hasta", "La fecha inicial debe ser anterior a la fecha final."],
          ["ventaMin", "ventaMax", "El valor mínimo no puede superar el valor máximo."],
          ["costoMin", "costoMax", "El costo mínimo no puede superar el costo máximo."],
          ["utilidadMin", "utilidadMax", "La utilidad mínima no puede superar la máxima."],
          ["margenMin", "margenMax", "El margen mínimo no puede superar el máximo."],
        ] as const;
        for (const [minName, maxName, message] of pairs) {
          const min = form.elements.namedItem(minName);
          const max = form.elements.namedItem(maxName);
          if (!(min instanceof HTMLInputElement) || !(max instanceof HTMLInputElement)) continue;
          const bothFilled = min.value !== "" && max.value !== "";
          const minValue = min.type === "date" ? min.value : Number(min.value);
          const maxValue = max.type === "date" ? max.value : Number(max.value);
          max.setCustomValidity(bothFilled && minValue > maxValue ? message : "");
        }
        if (!form.reportValidity()) event.preventDefault();
      }}
      onInput={(event) => {
        const target = event.target;
        if (target instanceof HTMLInputElement) target.setCustomValidity("");
      }}
    >
      {children}
    </form>
  );
}
