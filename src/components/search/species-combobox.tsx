"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { searchSpecies, type SpeciesMatch } from "@/lib/plants/queries";
import { createClient } from "@/lib/supabase/client";

type Props = {
  label: string;
  placeholder?: string;
  onSelect: (match: SpeciesMatch) => void;
  /** Extra content under the status line, e.g. a "suggest a species" link. */
  footer?: React.ReactNode;
  /** When nothing is found, offer to suggest the typed name as a new species. */
  offerSuggestion?: boolean;
  /** Floating over the map: the label is read by screen readers only and the empty status line takes no room. */
  compact?: boolean;
  autoFocus?: boolean;
};

const DEBOUNCE_MS = 250;
const MIN_CHARS = 2;

/** Accessible species autocomplete (ARIA combobox). Clears itself after a selection. */
export function SpeciesCombobox({
  label,
  placeholder = "Ex.: arruda, boldo, pitanga",
  onSelect,
  footer,
  offerSuggestion = false,
  compact = false,
  autoFocus = false,
}: Props) {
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

  function select(match: SpeciesMatch) {
    handleQueryChange("");
    setOpen(false);
    onSelect(match);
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

  const nothingFound = term.length >= MIN_CHARS && status === "idle" && results.length === 0;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className={compact ? "sr-only" : "text-base font-semibold text-leaf-900"}>
        {label}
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
          // Only when the field opens in a panel the user just asked for.
          autoFocus={autoFocus}
          placeholder={placeholder}
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          onKeyDown={handleKeyDown}
          className="field min-h-12 px-4"
        />

        <ul
          id={listboxId}
          role="listbox"
          aria-label="Plantas encontradas"
          hidden={!showList || results.length === 0}
          className="absolute inset-x-0 top-full z-1000 mt-1 max-h-80 overflow-y-auto rounded-lg border-3 border-ink bg-white py-1 shadow-brutal"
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
                className="flex min-h-12 cursor-pointer flex-col justify-center px-4 py-2 aria-selected:bg-mint"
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

      <p
        role="status"
        aria-live="polite"
        className={compact && !statusMessage ? "sr-only" : "min-h-5 text-sm text-ink-muted"}
      >
        {statusMessage}
      </p>

      {offerSuggestion && nothingFound ? (
        <Link
          href={`/sugerir-especie?nome=${encodeURIComponent(term)}`}
          className="self-start text-sm font-semibold text-leaf-700 underline"
        >
          Sugerir “{term}” como nova espécie
        </Link>
      ) : null}

      {footer}
    </div>
  );
}
