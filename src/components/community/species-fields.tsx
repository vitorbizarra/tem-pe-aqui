"use client";

import { useId } from "react";

import type { Tag } from "@/components/search/search-form";
import { MAX_DESCRIPTION } from "@/lib/validation/species-suggestion";

/** Raw form values; speciesSuggestionSchema turns them into what the database gets. */
export type SpeciesFieldValues = {
  mainCommonName: string;
  scientificName: string;
  /** Comma-separated, as typed. */
  otherNames: string;
  tagSlugs: string[];
  description: string;
};

export const EMPTY_SPECIES_FIELDS: SpeciesFieldValues = {
  mainCommonName: "",
  scientificName: "",
  otherNames: "",
  tagSlugs: [],
  description: "",
};

type Props = {
  values: SpeciesFieldValues;
  onChange: (change: Partial<SpeciesFieldValues>) => void;
  tags: Tag[];
};

/** Fields of a species: used to suggest one and by admins to fix a suggestion. */
export function SpeciesFields({ values, onChange, tags }: Props) {
  const ids = {
    name: useId(),
    scientific: useId(),
    scientificHint: useId(),
    others: useId(),
    othersHint: useId(),
    description: useId(),
  };

  function toggleTag(slug: string) {
    onChange({
      tagSlugs: values.tagSlugs.includes(slug)
        ? values.tagSlugs.filter((s) => s !== slug)
        : [...values.tagSlugs, slug],
    });
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <label htmlFor={ids.name} className="font-semibold text-leaf-900">
          Nome popular
        </label>
        <input
          id={ids.name}
          value={values.mainCommonName}
          onChange={(event) => onChange({ mainCommonName: event.target.value })}
          maxLength={80}
          required
          autoComplete="off"
          className="field min-h-12"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={ids.scientific} className="font-semibold text-leaf-900">
          Nome científico <span className="font-normal text-ink-muted">(opcional)</span>
        </label>
        <p id={ids.scientificHint} className="text-sm text-ink-muted">
          Ex.: <i>Plectranthus barbatus</i>.
        </p>
        <input
          id={ids.scientific}
          value={values.scientificName}
          onChange={(event) => onChange({ scientificName: event.target.value })}
          maxLength={120}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={ids.scientificHint}
          className="field min-h-12"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={ids.others} className="font-semibold text-leaf-900">
          Outros nomes <span className="font-normal text-ink-muted">(opcional)</span>
        </label>
        <p id={ids.othersHint} className="text-sm text-ink-muted">
          Separados por vírgula.
        </p>
        <input
          id={ids.others}
          value={values.otherNames}
          onChange={(event) => onChange({ otherNames: event.target.value })}
          autoComplete="off"
          aria-describedby={ids.othersHint}
          className="field min-h-12"
        />
      </div>

      <fieldset className="flex flex-col">
        <legend className="mb-1 font-semibold text-leaf-900">
          Para que se usa <span className="font-normal text-ink-muted">(opcional)</span>
        </legend>
        <div className="grid grid-cols-2 gap-x-4">
          {tags.map((tag) => (
            <label key={tag.slug} className="flex min-h-11 cursor-pointer items-center gap-3 text-ink">
              <input
                type="checkbox"
                checked={values.tagSlugs.includes(tag.slug)}
                onChange={() => toggleTag(tag.slug)}
                className="size-5 accent-ink"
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
          value={values.description}
          onChange={(event) => onChange({ description: event.target.value })}
          maxLength={MAX_DESCRIPTION}
          rows={3}
          className="field py-3"
        />
      </div>
    </>
  );
}
