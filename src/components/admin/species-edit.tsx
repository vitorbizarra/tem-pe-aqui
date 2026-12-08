"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import {
  EMPTY_SPECIES_FIELDS,
  SpeciesFields,
  type SpeciesFieldValues,
} from "@/components/community/species-fields";
import type { Tag } from "@/components/search/search-form";
import { updateSpeciesSuggestion } from "@/lib/admin/moderation";
import { plantErrorMessage } from "@/lib/plants/errors";
import { createClient } from "@/lib/supabase/client";
import { firstIssue } from "@/lib/validation/plant-form";
import { speciesSuggestionSchema } from "@/lib/validation/species-suggestion";

type Props = {
  speciesId: string;
  tags: Tag[];
  current: {
    mainCommonName: string;
    scientificName: string | null;
    otherNames: string[];
    tagSlugs: string[];
    description: string | null;
  };
};

/** "Editar" on a pending suggestion: fix typos or details before approving. */
export function SpeciesEdit({ speciesId, tags, current }: Props) {
  const router = useRouter();
  const formId = useId();
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState<SpeciesFieldValues>(EMPTY_SPECIES_FIELDS);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function start() {
    setValues({
      mainCommonName: current.mainCommonName,
      scientificName: current.scientificName ?? "",
      otherNames: current.otherNames.join(", "),
      tagSlugs: current.tagSlugs,
      description: current.description ?? "",
    });
    setError(null);
    setSaved(false);
    setEditing(true);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const parsed = speciesSuggestionSchema.safeParse(values);
    if (!parsed.success) return setError(firstIssue(parsed.error));

    setSaving(true);
    try {
      await updateSpeciesSuggestion(createClient(), speciesId, parsed.data);
      setEditing(false);
      setSaved(true);
      // Shows the corrected details and rechecks similar species.
      router.refresh();
    } catch (caught) {
      setError(plantErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={start}
          aria-controls={formId}
          aria-expanded={false}
          className="btn btn-secondary min-h-11 self-start px-4"
        >
          Editar sugestão
        </button>
        {saved ? (
          <p role="status" className="font-medium text-ink">
            Correções salvas. Confira e aprove quando estiver certo.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form
      id={formId}
      onSubmit={save}
      noValidate
      aria-label="Editar sugestão"
      className="flex flex-col gap-5 border-t-2 border-ink pt-4"
    >
      <SpeciesFields
        values={values}
        onChange={(change) => setValues((old) => ({ ...old, ...change }))}
        tags={tags}
      />
      {error ? (
        <p role="alert" className="font-medium text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={saving} aria-busy={saving} className="btn btn-primary min-h-11 px-4">
          {saving ? "Salvando…" : "Salvar correções"}
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          disabled={saving}
          className="btn btn-secondary min-h-11 px-4"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
