"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { Tag } from "@/components/search/search-form";
import { suggestSpecies } from "@/lib/community/species-suggestions";
import { plantErrorMessage } from "@/lib/plants/errors";
import { createClient } from "@/lib/supabase/client";
import { firstIssue } from "@/lib/validation/plant-form";
import { speciesSuggestionSchema } from "@/lib/validation/species-suggestion";

import { EMPTY_SPECIES_FIELDS, SpeciesFields, type SpeciesFieldValues } from "./species-fields";

type Props = {
  tags: Tag[];
  /** Name typed in a search that found nothing. */
  initialName: string;
};

export function SpeciesSuggestionForm({ tags, initialName }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<SpeciesFieldValues>({
    ...EMPTY_SPECIES_FIELDS,
    mainCommonName: initialName,
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentName, setSentName] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSentName(null);
    const parsed = speciesSuggestionSchema.safeParse(values);
    if (!parsed.success) return setError(firstIssue(parsed.error));

    setSending(true);
    try {
      await suggestSpecies(createClient(), parsed.data);
      setSentName(parsed.data.mainCommonName);
      setValues(EMPTY_SPECIES_FIELDS);
      router.refresh();
    } catch (caught) {
      setError(plantErrorMessage(caught));
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <SpeciesFields
        values={values}
        onChange={(change) => setValues((current) => ({ ...current, ...change }))}
        tags={tags}
      />

      {error ? (
        <p role="alert" className="font-medium text-danger">
          {error}
        </p>
      ) : null}
      {sentName ? (
        <p role="status" className="box bg-leaf-50 p-4 font-medium text-leaf-900">
          Sugestão “{sentName}” enviada. Ela entra na busca quando um administrador aprovar.
        </p>
      ) : null}

      <button type="submit" disabled={sending} aria-busy={sending} className="btn btn-primary min-h-12 px-5">
        {sending ? "Enviando…" : "Enviar sugestão"}
      </button>
    </form>
  );
}
