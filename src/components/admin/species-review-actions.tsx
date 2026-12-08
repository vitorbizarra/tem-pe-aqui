"use client";

import { useState } from "react";

import { reviewSpecies, type SpeciesReviewAction } from "@/lib/admin/moderation";
import { plantErrorMessage } from "@/lib/plants/errors";
import { createClient } from "@/lib/supabase/client";

type Props = {
  speciesId: string;
  name: string;
};

/** Approve or reject a species suggestion. Rejecting asks for confirmation: it deletes the suggestion. */
export function SpeciesReviewActions({ speciesId, name }: Props) {
  const [confirmingReject, setConfirmingReject] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function review(action: SpeciesReviewAction) {
    setBusy(true);
    setError(null);
    try {
      await reviewSpecies(createClient(), speciesId, action);
      // No refresh: the card stays with its result instead of vanishing from the list.
      setDone(action === "approve" ? `${name} aprovada: já aparece na busca.` : "Sugestão recusada.");
    } catch (caught) {
      setError(plantErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <p role="status" className="font-medium text-leaf-800">
        {done}
      </p>
    );
  }

  return (
    <div role="group" aria-label={`Decisão sobre a sugestão ${name}`} className="flex flex-col gap-2">
      {confirmingReject ? (
        <>
          <p className="font-medium text-ink">Recusar e apagar esta sugestão?</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => review("reject")}
              disabled={busy}
              aria-busy={busy}
              className="min-h-11 rounded-xl bg-danger px-4 font-semibold text-white disabled:opacity-70"
            >
              {busy ? "Recusando…" : "Sim, recusar"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmingReject(false)}
              disabled={busy}
              className="min-h-11 rounded-xl border border-ink/25 px-4 font-semibold text-ink"
            >
              Cancelar
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => review("approve")}
            disabled={busy}
            aria-busy={busy}
            className="min-h-11 rounded-xl bg-leaf-700 px-4 font-semibold text-white hover:bg-leaf-800 disabled:opacity-70"
          >
            {busy ? "Aprovando…" : "Aprovar"}
          </button>
          <button
            type="button"
            onClick={() => setConfirmingReject(true)}
            disabled={busy}
            className="min-h-11 rounded-xl px-4 font-semibold text-danger hover:bg-white"
          >
            Recusar
          </button>
        </div>
      )}
      {error ? (
        <p role="alert" className="font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
