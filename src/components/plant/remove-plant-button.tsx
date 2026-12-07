"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { plantErrorMessage } from "@/lib/plants/errors";
import { removePlant } from "@/lib/plants/mutations";
import { createClient } from "@/lib/supabase/client";

type Props = {
  plantId: string;
  speciesName: string;
};

/** Two-step removal (inline confirmation, no browser dialog). */
export function RemovePlantButton({ plantId, speciesName }: Props) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setRemoving(true);
    setError(null);
    try {
      await removePlant(createClient(), plantId);
      router.refresh();
    } catch (caught) {
      setError(plantErrorMessage(caught));
      setRemoving(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="min-h-11 rounded-xl px-4 font-semibold text-danger hover:bg-white"
      >
        Remover<span className="sr-only"> pé de {speciesName}</span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={`Confirmar remoção do pé de ${speciesName}`}
      className="flex flex-col gap-2"
    >
      <p className="text-sm font-medium text-ink">
        Remover este pé do mapa? Faça isso se ele foi cortado ou se você cadastrou por engano.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={confirm}
          disabled={removing}
          aria-busy={removing}
          className="min-h-11 rounded-xl bg-danger px-4 font-semibold text-white disabled:opacity-70"
        >
          {removing ? "Removendo…" : "Sim, remover"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={removing}
          className="min-h-11 rounded-xl border border-ink/25 px-4 font-semibold text-ink"
        >
          Cancelar
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
