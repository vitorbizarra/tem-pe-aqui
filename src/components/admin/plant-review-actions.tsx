"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { SpeciesCombobox } from "@/components/search/species-combobox";
import { resolvePlantReview, type PlantReviewAction } from "@/lib/admin/moderation";
import { plantErrorMessage } from "@/lib/plants/errors";
import type { SpeciesMatch } from "@/lib/plants/queries";
import { createClient } from "@/lib/supabase/client";

type Props = {
  plantId: string;
  speciesName: string;
  /**
   * Reload the page after deciding (plant page). In the queue the item stays
   * with its result message, so the list does not jump under the admin.
   */
  refreshAfter?: boolean;
};

const DONE: Record<PlantReviewAction, string> = {
  restore: "Pé liberado: voltou para o mapa.",
  change_species: "Espécie trocada: o pé voltou para o mapa.",
  remove: "Pé removido.",
};

/** Admin decision for a plant hidden after "wrong species" reports. */
export function PlantReviewActions({ plantId, speciesName, refreshAfter = false }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "change" | "remove">("idle");
  const [newSpecies, setNewSpecies] = useState<SpeciesMatch | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function resolve(action: PlantReviewAction) {
    setBusy(true);
    setError(null);
    try {
      await resolvePlantReview(createClient(), plantId, action, newSpecies?.id);
      setDone(DONE[action]);
      if (refreshAfter) router.refresh();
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
    <div role="group" aria-label={`Decisão sobre o pé de ${speciesName}`} className="flex flex-col gap-3">
      {mode === "idle" ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => resolve("restore")}
            disabled={busy}
            aria-busy={busy}
            className="min-h-11 rounded-xl bg-leaf-700 px-4 font-semibold text-white hover:bg-leaf-800 disabled:opacity-70"
          >
            {busy ? "Salvando…" : `É ${speciesName} mesmo`}
          </button>
          <button
            type="button"
            onClick={() => setMode("change")}
            disabled={busy}
            className="min-h-11 rounded-xl border border-leaf-700 px-4 font-semibold text-leaf-800 hover:bg-leaf-50"
          >
            Trocar a espécie
          </button>
          <button
            type="button"
            onClick={() => setMode("remove")}
            disabled={busy}
            className="min-h-11 rounded-xl px-4 font-semibold text-danger hover:bg-white"
          >
            Remover o pé
          </button>
        </div>
      ) : null}

      {mode === "change" ? (
        <div className="flex flex-col gap-3">
          <SpeciesCombobox
            label="Qual é a espécie certa?"
            onSelect={(match) => {
              setNewSpecies(match);
              setError(null);
            }}
          />
          {newSpecies ? (
            <p className="font-medium text-ink">
              Trocar de <strong>{speciesName}</strong> para <strong>{newSpecies.main_common_name}</strong>?
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => resolve("change_species")}
              disabled={busy || !newSpecies}
              aria-busy={busy}
              className="min-h-11 rounded-xl bg-leaf-700 px-4 font-semibold text-white hover:bg-leaf-800 disabled:opacity-50"
            >
              {busy ? "Salvando…" : "Trocar e liberar"}
            </button>
            <CancelButton
              disabled={busy}
              onClick={() => {
                setMode("idle");
                setNewSpecies(null);
              }}
            />
          </div>
        </div>
      ) : null}

      {mode === "remove" ? (
        <div className="flex flex-col gap-2">
          <p className="font-medium text-ink">
            Remover este pé do mapa? Faça isso se a foto não mostra a planta ou se o cadastro é falso.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => resolve("remove")}
              disabled={busy}
              aria-busy={busy}
              className="min-h-11 rounded-xl bg-danger px-4 font-semibold text-white disabled:opacity-70"
            >
              {busy ? "Removendo…" : "Sim, remover"}
            </button>
            <CancelButton disabled={busy} onClick={() => setMode("idle")} />
          </div>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function CancelButton({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="min-h-11 rounded-xl border border-ink/25 px-4 font-semibold text-ink"
    >
      Cancelar
    </button>
  );
}
