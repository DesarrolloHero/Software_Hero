"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cancelQuoteAction } from "./actions";

/** Anulación con motivo. No borra: la cotización queda visible como Anulada y en la bitácora. */
export function CancelQuote({ code }: { code: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    setError("");
    const result = await cancelQuoteAction(code, reason);
    setPending(false);
    if (result.ok) router.refresh();
    else setError(result.error);
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}>
        Anular cotización
      </button>
    );
  }
  return (
    <div className="quotes-confirm">
      <label>
        Motivo de la anulación
        <input value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      {error ? (
        <p className="quotes-errors" role="alert">
          {error}
        </p>
      ) : null}
      <button type="button" disabled={pending} onClick={confirm}>
        {pending ? "Anulando…" : "Confirmar anulación"}
      </button>
      <button type="button" onClick={() => setOpen(false)}>
        Volver
      </button>
    </div>
  );
}
