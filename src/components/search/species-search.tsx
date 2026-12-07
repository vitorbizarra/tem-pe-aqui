"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { searchSpecies, type SpeciesMatch } from "@/lib/plants/queries";
import { createClient } from "@/lib/supabase/client";
import { mapFiltersToQuery, type MapFilters } from "@/lib/validation/map-filters";

type Props = {
  filters: MapFilters;
  /** Name of the species in the URL filter, resolved on the server. */
  selectedSpeciesName: string | null;
};

const DEBOUNCE_MS = 250;
const MIN_CHARS = 2;

export function SpeciesSearch({ filters, selectedSpeciesName }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const inputId = useId();
  const listboxId = useId();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SpeciesMatch[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const requestId = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  // Cancel a pending debounced search when the component unmounts.
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function handleQueryChange(value: string) {
    setQuery(value);
    setOpen(true);
    window.clearTimeout(timer.current);

    const term = value.trim();
    const current = ++requestId.current;
    if (term.length < MIN_CHARS) {
      setResults([]);
      setStatus("idle");
      return;
    }

    setStatus("loading");
    timer.current = window.setTimeout(async () => {
      try {
        const matches = await searchSpecies(createClient(), term);
        if (current !== requestId.current) return; // a newer query was typed
        setResults(matches);
        setActiveIndex(matches.length > 0 ? 0 : -1);
        setStatus("idle");
      } catch {
        if (current !== requestId.current) return;
        setResults([]);
        setStatus("error");
      }
    }, DEBOUNCE_MS);
  }

  function navigate(next: MapFilters) {
    router.replace(`${pathname}${mapFiltersToQuery(next)}`, { scroll: false });
  }

  function select(match: SpeciesMatch) {
    handleQueryChange("");
    setOpen(false);
    navigate({ ...filters, speciesId: match.id });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => Math.min(results.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(0, index - 1));
    } else if (event.key === "Enter") {
      const match = results[activeIndex];
      if (open && match) {
        event.preventDefault();
        select(match);
      }
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  const term = query.trim();
  const showList = open && term.length >= MIN_CHARS;
  const activeOptionId = showList && activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined;

  let statusMessage = "";
  if (term.length >= MIN_CHARS) {
    if (status === "loading") statusMessage = "Buscando…";
    else if (status === "error") statusMessage = "Não foi possível buscar agora. Tente de novo.";
    else if (results.length === 0) statusMessage = `Nenhuma planta encontrada para “${term}”.`;
    else
      statusMessage =
        results.length === 1 ? "1 planta encontrada." : `${results.length} plantas encontradas.`;
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-base font-semibold text-leaf-900">
        Qual planta você procura?
      </label>

      <div className="relative">
        <input
          id={inputId}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
          placeholder="Ex.: arruda, boldo, pitanga"
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          onKeyDown={handleKeyDown}
          className="min-h-12 w-full rounded-xl border border-ink/25 bg-white px-4 text-base text-ink placeholder:text-ink-muted"
        />

        <ul
          id={listboxId}
          role="listbox"
          aria-label="Plantas encontradas"
          hidden={!showList || results.length === 0}
          className="absolute inset-x-0 top-full z-1000 mt-1 max-h-80 overflow-y-auto rounded-xl border border-ink/15 bg-white py-1 shadow-lg"
        >
          {results.map((match, index) => {
            const alsoKnownAs =
              match.matched_name.toLocaleLowerCase("pt-BR") !==
              match.main_common_name.toLocaleLowerCase("pt-BR")
                ? match.matched_name
                : null;
            return (
              <li
                key={match.id}
                id={`${listboxId}-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(match)}
                onMouseEnter={() => setActiveIndex(index)}
                className="flex min-h-12 cursor-pointer flex-col justify-center px-4 py-2 aria-selected:bg-leaf-50"
              >
                <span className="font-semibold text-ink">{match.main_common_name}</span>
                <span className="text-sm text-ink-muted">
                  {alsoKnownAs ? <>também chamada de “{alsoKnownAs}”</> : null}
                  {alsoKnownAs && match.scientific_name ? " · " : null}
                  {match.scientific_name ? <i>{match.scientific_name}</i> : null}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <p role="status" aria-live="polite" className="min-h-5 text-sm text-ink-muted">
        {statusMessage}
      </p>

      {filters.speciesId && selectedSpeciesName ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-ink-muted">Mostrando:</span>
          <button
            type="button"
            onClick={() => navigate({ ...filters, speciesId: null })}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-leaf-100 px-4 text-sm font-semibold text-leaf-800 hover:bg-leaf-50"
          >
            {selectedSpeciesName}
            <span aria-hidden="true">×</span>
            <span className="sr-only">(remover filtro)</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
