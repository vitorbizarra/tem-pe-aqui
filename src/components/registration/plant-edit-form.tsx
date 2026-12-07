"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { plantErrorMessage } from "@/lib/plants/errors";
import { updatePlant } from "@/lib/plants/mutations";
import { createClient } from "@/lib/supabase/client";
import { firstIssue, plantDetailsSchema, type Precision } from "@/lib/validation/plant-form";

import { LocationFields, locationProblem, type LocationValue } from "./location-fields";
import { NotesField } from "./notes-field";

type Props = {
  plantId: string;
  speciesName: string;
  /** Exact location: only the owner gets this page. */
  location: { lat: number; lng: number };
  precision: Precision;
  isPrivateProperty: boolean;
  notes: string | null;
};

export function PlantEditForm(props: Props) {
  const router = useRouter();
  const [location, setLocation] = useState<LocationValue>({
    location: { ...props.location, zoom: 18 },
    precision: props.precision,
    isPrivateProperty: props.isPrivateProperty,
    precisionTouched: true,
  });
  const [notes, setNotes] = useState(props.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const moved =
    location.location !== null &&
    (Math.abs(location.location.lat - props.location.lat) > 1e-6 ||
      Math.abs(location.location.lng - props.location.lng) > 1e-6);
  const reshuffles = location.precision === "approximate" && (moved || props.precision !== "approximate");

  function changeLocation(value: LocationValue) {
    setLocation(value);
    if (locationProblem(value) === null) setError(null);
  }

  async function save() {
    setError(null);
    const problem = locationProblem(location);
    if (problem) return setError(problem);

    const parsed = plantDetailsSchema.safeParse({
      location: location.location ? { lat: location.location.lat, lng: location.location.lng } : null,
      precision: location.precision,
      isPrivateProperty: location.isPrivateProperty,
      notes,
    });
    if (!parsed.success) return setError(firstIssue(parsed.error));

    setSaving(true);
    try {
      await updatePlant(createClient(), props.plantId, parsed.data);
      router.push("/meus-pes");
      router.refresh();
    } catch (caught) {
      setError(plantErrorMessage(caught));
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <LocationFields value={location} onChange={changeLocation} initial={location.location} />
      {reshuffles ? (
        <p role="note" className="text-sm text-ink">
          Ao salvar, a região mostrada para outras pessoas será sorteada de novo em volta do novo ponto.
        </p>
      ) : null}
      <NotesField
        value={notes}
        onChange={setNotes}
        approximate={location.precision === "approximate"}
        disabled={saving}
      />

      {error ? (
        <p role="alert" className="font-medium text-danger">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Link
          href="/meus-pes"
          className="flex min-h-12 items-center justify-center rounded-xl border border-ink/25 px-5 font-semibold text-ink hover:bg-white"
        >
          Cancelar
        </Link>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          aria-busy={saving}
          className="min-h-12 rounded-xl bg-leaf-700 px-6 font-semibold text-white hover:bg-leaf-800 disabled:cursor-wait disabled:opacity-80"
        >
          {saving ? "Salvando…" : `Salvar pé de ${props.speciesName}`}
        </button>
      </div>
    </div>
  );
}
