"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import type { Tag } from "@/components/search/tag-filter";
import { suggestSpecies } from "@/lib/community/species-suggestions";
import { plantErrorMessage } from "@/lib/plants/errors";
import { createClient } from "@/lib/supabase/client";
import { firstIssue } from "@/lib/validation/plant-form";
import { MAX_DESCRIPTION, speciesSuggestionSchema } from "@/lib/validation/species-suggestion";

type Props = {
  tags: Tag[];
  /** Name typed in a search that found nothing. */
  initialName: string;
};

const FIELD = "w-full rounded-xl border border-ink/25 bg-white px-4 text-base text-ink";

export function SpeciesSuggestionForm({ tags, initialName }: Props) {
  const router = useRouter();
  const ids = {
    name: useId(),
    scientific: useId(),
    scientificHint: useId(),
    others: useId(),
    othersHint: useId(),
    description: useId(),
  };

  const [mainCommonName, setMainCommonName] = useState(initialName);
  const [scientificName, setScientificName] = useState("");
  const [otherNames, setOtherNames] = useState("");
  const [tagSlugs, setTagSlugs] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentName, setSentName] = useState<string | null>(null);

  function toggleTag(slug: string) {
    setTagSlugs((current) =>
      current.includes(slug) ? current.filter((s) => s !== slug) : [...current, slug],
    );
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSentName(null);
    const parsed = speciesSuggestionSchema.safeParse({
      mainCommonName,
      scientificName,
      otherNames,
      tagSlugs,
      description,
    });
    if (!parsed.success) return setError(firstIssue(parsed.error));

    setSending(true);
    try {
      await suggestSpecies(createClient(), parsed.data);
      setSentName(parsed.data.mainCommonName);
      setMainCommonName("");
      setScientificName("");
      setOtherNames("");
      setTagSlugs([]);
      setDescription("");
      router.refresh();
    } catch (caught) {
      setError(plantErrorMessage(caught));
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor={ids.name} className="font-semibold text-leaf-900">
          Nome popular
        </label>
        <input
          id={ids.name}
          value={mainCommonName}
          onChange={(event) => setMainCommonName(event.target.value)}
          maxLength={80}
          required
          autoComplete="off"
          className={`${FIELD} min-h-12`}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={ids.scientific} className="font-semibold text-leaf-900">
          Nome científico <span className="font-normal text-ink-muted">(opcional)</span>
        </label>
        <p id={ids.scientificHint} className="text-sm text-ink-muted">
          Se souber. Ex.: <i>Plectranthus barbatus</i>.
        </p>
        <input
          id={ids.scientific}
          value={scientificName}
          onChange={(event) => setScientificName(event.target.value)}
          maxLength={120}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={ids.scientificHint}
          className={`${FIELD} min-h-12`}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={ids.others} className="font-semibold text-leaf-900">
          Outros nomes <span className="font-normal text-ink-muted">(opcional)</span>
        </label>
        <p id={ids.othersHint} className="text-sm text-ink-muted">
          Como a planta também é conhecida, separados por vírgula. Ajuda as pessoas a encontrarem.
        </p>
        <input
          id={ids.others}
          value={otherNames}
          onChange={(event) => setOtherNames(event.target.value)}
          autoComplete="off"
          aria-describedby={ids.othersHint}
          className={`${FIELD} min-h-12`}
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-semibold text-leaf-900">
          Para que se usa <span className="font-normal text-ink-muted">(opcional)</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <label
              key={tag.slug}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-ink/25 bg-white px-4 has-checked:border-leaf-700 has-checked:bg-leaf-50"
            >
              <input
                type="checkbox"
                checked={tagSlugs.includes(tag.slug)}
                onChange={() => toggleTag(tag.slug)}
                className="size-4 accent-leaf-700"
              />
              {tag.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor={ids.description} className="font-semibold text-leaf-900">
          Como reconhecer <span className="font-normal text-ink-muted">(opcional)</span>
        </label>
        <textarea
          id={ids.description}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={MAX_DESCRIPTION}
          rows={3}
          className={`${FIELD} py-3`}
        />
      </div>

      {error ? (
        <p role="alert" className="font-medium text-danger">
          {error}
        </p>
      ) : null}
      {sentName ? (
        <p
          role="status"
          className="rounded-xl border border-leaf-600 bg-leaf-50 p-4 font-medium text-leaf-900"
        >
          Obrigado! A sugestão “{sentName}” foi enviada. Ela aparece na busca depois que um administrador
          aprovar.
        </p>
      ) : null}

      <button
        type="submit"
        disabled={sending}
        aria-busy={sending}
        className="min-h-12 rounded-xl bg-leaf-700 px-5 font-semibold text-white hover:bg-leaf-800 disabled:opacity-70"
      >
        {sending ? "Enviando…" : "Enviar sugestão"}
      </button>
    </form>
  );
}
