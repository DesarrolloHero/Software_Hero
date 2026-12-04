"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setQuoteReviewAction } from "./actions";

/** Enviar a revisión (con motivo) o quitar de revisión. Las cotizaciones siguen con su estado comercial. */
export function ReviewQuote({
  code,
  enRevision,
  motivo,
}: {
  code: string;
  enRevision: boolean;
  motivo: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function run(on: boolean) {
    setPending(true);
    setError("");
    const result = await setQuoteReviewAction(code, on, reason);
    setPending(false);
    if (result.ok) {
      setOpen(false);
      setReason("");
      router.refresh();
    } else {
      setError(result.error);
    }
  }

  if (enRevision) {
    return (
      <div className="quotes-confirm">
        <p>
          <strong>En revisión:</strong> {motivo ?? "Sin motivo registrado"}
        </p>
        {error ? (
          <p className="quotes-errors" role="alert">
            {error}
          </p>
        ) : null}
        <button type="button" disabled={pending} onClick={() => run(false)}>
          {pending ? "Guardando…" : "Quitar de revisión"}
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}>
        Enviar a revisión
      </button>
    );
  }
  return (
    <div className="quotes-confirm">
      <label>
        Motivo de la revisión
        <input value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      {error ? (
        <p className="quotes-errors" role="alert">
          {error}
        </p>
      ) : null}
      <button type="button" disabled={pending} onClick={() => run(true)}>
        {pending ? "Guardando…" : "Confirmar revisión"}
      </button>
      <button type="button" onClick={() => setOpen(false)}>
        Volver
      </button>
    </div>
  );
}
