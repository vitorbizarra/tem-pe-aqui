"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";

import { mapFiltersToQuery, type MapFilters } from "@/lib/validation/map-filters";

import { SpeciesCombobox } from "./species-combobox";

export type Tag = {
  slug: string;
  label: string;
};

type Props = {
  tags: Tag[];
  filters: MapFilters;
  /** Name of the species in the URL filter, resolved on the server. */
  speciesName: string | null;
  /** Apply each change right away (desktop sidebar) instead of waiting for "Pesquisar". */
  autoApply?: boolean;
  /** Called after the filters are applied, e.g. to close the panel. */
  onApplied?: () => void;
  autoFocus?: boolean;
};

type Species = { id: string; name: string };

/**
 * Species and usage filters for the map. A plain GET form, so it still works
 * before JavaScript loads; with JavaScript it updates the URL in place.
 */
export function SearchForm({ tags, filters, speciesName, autoApply = false, onApplied, autoFocus }: Props) {
  const router = useRouter();
  const tagsLabelId = useId();
  const [species, setSpecies] = useState<Species | null>(
    filters.speciesId && speciesName ? { id: filters.speciesId, name: speciesName } : null,
  );
  const [tag, setTag] = useState<string | null>(filters.tag);

  function apply(next: { species: Species | null; tag: string | null }) {
    router.replace(`/mapa${mapFiltersToQuery({ speciesId: next.species?.id ?? null, tag: next.tag })}`, {
      scroll: false,
    });
    onApplied?.();
  }

  function change(next: { species: Species | null; tag: string | null }) {
    setSpecies(next.species);
    setTag(next.tag);
    if (autoApply) apply(next);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply({ species, tag });
  }

  return (
    <form action="/mapa" method="get" onSubmit={handleSubmit} className="flex flex-col gap-4">
      {species ? <input type="hidden" name="especie" value={species.id} /> : null}

      <SpeciesCombobox
        label="Qual planta você procura?"
        placeholder="Qual planta você procura?"
        onSelect={(match) => change({ species: { id: match.id, name: match.main_common_name }, tag })}
        offerSuggestion
        compact
        autoFocus={autoFocus}
        footer={
          species ? (
            <button
              type="button"
              onClick={() => change({ species: null, tag })}
              className="chip self-start bg-mint shadow-brutal-sm"
            >
              {species.name}
              <span aria-hidden="true">×</span>
              <span className="sr-only">(remover planta)</span>
            </button>
          ) : null
        }
      />

      <div role="radiogroup" aria-labelledby={tagsLabelId} className="flex flex-col gap-2">
        <span id={tagsLabelId} className="text-sm font-bold text-ink">
          Uso
        </span>
        <div className="flex flex-wrap gap-2">
          {[{ slug: "", label: "Todos" }, ...tags].map((option) => (
            <label key={option.slug || "all"} className="chip cursor-pointer">
              <input
                type="radio"
                name="uso"
                value={option.slug}
                checked={(tag ?? "") === option.slug}
                onChange={() => change({ species, tag: option.slug || null })}
                className="sr-only"
              />
              {option.label}
            </label>
          ))}
        </div>
      </div>

      {autoApply ? null : (
        <button type="submit" className="btn btn-primary w-full text-base">
          <SearchIcon />
          Pesquisar
        </button>
      )}
    </form>
  );
}

export function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth={2.5}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m20 20-4.5-4.5" strokeLinecap="round" />
    </svg>
  );
}
