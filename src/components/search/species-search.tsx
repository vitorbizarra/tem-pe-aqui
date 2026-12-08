"use client";

import { usePathname, useRouter } from "next/navigation";

import { mapFiltersToQuery, type MapFilters } from "@/lib/validation/map-filters";

import { SpeciesCombobox } from "./species-combobox";

type Props = {
  filters: MapFilters;
  /** Name of the species in the URL filter, resolved on the server. */
  selectedSpeciesName: string | null;
};

/** Home page search: picking a species filters the map through the URL. */
export function SpeciesSearch({ filters, selectedSpeciesName }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  function navigate(next: MapFilters) {
    router.replace(`${pathname}${mapFiltersToQuery(next)}`, { scroll: false });
  }

  return (
    <SpeciesCombobox
      label="Qual planta você procura?"
      onSelect={(match) => navigate({ ...filters, speciesId: match.id })}
      offerSuggestion
      compact
      placeholder="Qual planta você procura?"
      footer={
        filters.speciesId && selectedSpeciesName ? (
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
        ) : null
      }
    />
  );
}
