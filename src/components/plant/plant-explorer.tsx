"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";

import { PlantMap, type MapFocus } from "@/components/map/plant-map-loader";
import { getCurrentPosition, GeolocationFailure, type Coordinates } from "@/lib/geo/geolocation";
import { fetchNearbyPlants, type NearbyPlant } from "@/lib/plants/queries";
import { createClient } from "@/lib/supabase/client";
import { mapHref, type MapFilters } from "@/lib/validation/map-filters";
import { SearchForm, SearchIcon, type Tag } from "@/components/search/search-form";

import { NearbyList } from "./nearby-list";

const NEARBY_RADIUS_M = 10000;
const NEAR_ME_ZOOM = 15;
const PLANT_ZOOM = 17;
const APPROXIMATE_PLANT_ZOOM = 16;

type Props = {
  filters: MapFilters;
  speciesName: string | null;
  /** Usage tags offered as filters. */
  tags: Tag[];
  /** Plant in ?pe=, whose details are open over the map. */
  selectedPlant: { id: string; lat: number; lng: number; approximate: boolean } | null;
  /** Its details, rendered on the server. */
  details: ReactNode;
};

type Keyed<T> = { key: string; value: T };

/**
 * Full-screen map. Phones: a search button that opens a side panel, a
 * floating "near me" button and, after locating, the list under the map.
 * Desktop: search and list in a side panel. Location is requested only when
 * the user taps the button.
 */
export function PlantExplorer({ filters, speciesName, tags, selectedPlant, details }: Props) {
  const router = useRouter();
  const listId = useId();
  const detailsRef = useRef<HTMLDivElement>(null);
  // Plant picked on the map whose details are still loading.
  const [pendingPlantId, setPendingPlantId] = useState<string | null>(null);
  const searchTitleId = useId();
  const searchDialog = useRef<HTMLDialogElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  // Phones: the list opens after locating and can be folded to see more map.
  const [listOpen, setListOpen] = useState(false);
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [nearby, setNearby] = useState<Keyed<NearbyPlant[]> | null>(null);
  const [nearbyError, setNearbyError] = useState<Keyed<string> | null>(null);

  // Identifies the request the visible list should answer. When it changes
  // (new location or filters), the previous result is stale until the new one lands.
  const nearbyKey = location ? `${location.lat},${location.lng}|${filters.speciesId}|${filters.tag}` : null;

  useEffect(() => {
    if (!location || !nearbyKey) return;
    let cancelled = false;
    fetchNearbyPlants(createClient(), location, filters, { radiusM: NEARBY_RADIUS_M })
      .then((plants) => {
        if (!cancelled) setNearby({ key: nearbyKey, value: plants });
      })
      .catch(() => {
        if (!cancelled) {
          setNearbyError({
            key: nearbyKey,
            value: "Não foi possível buscar os pés próximos. Tente de novo.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
    // nearbyKey already encodes location and filters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nearbyKey]);

  async function handleNearMe() {
    setLocating(true);
    setLocationError(null);
    try {
      const position = await getCurrentPosition();
      setLocation(position);
      setFocus({ lat: position.lat, lng: position.lng, zoom: NEAR_ME_ZOOM, key: Date.now() });
      setListOpen(true);
    } catch (error) {
      setLocationError(
        error instanceof GeolocationFailure ? error.message : "Não foi possível obter sua localização.",
      );
    } finally {
      setLocating(false);
    }
  }

  const selectedId = selectedPlant?.id ?? null;
  const detailsLoading = pendingPlantId !== null && pendingPlantId !== selectedId;
  const detailsOpen = selectedId !== null || detailsLoading;

  // Fly to the plant whose details just opened, closer if the map is far out.
  const plantFocus = useMemo<MapFocus | null>(
    () =>
      selectedPlant
        ? {
            lat: selectedPlant.lat,
            lng: selectedPlant.lng,
            zoom: selectedPlant.approximate ? APPROXIMATE_PLANT_ZOOM : PLANT_ZOOM,
            key: selectedPlant.id,
            atLeast: true,
          }
        : null,
    // Only a different plant should move the map, not a refresh of the same one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedId],
  );

  // Move focus to the details so keyboard and screen reader users land on them.
  useEffect(() => {
    if (selectedId) detailsRef.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }, [selectedId]);

  function selectPlant(plantId: string) {
    if (plantId === selectedId) return;
    setPendingPlantId(plantId);
    // Push, so the phone's back button closes the details.
    router.push(mapHref(filters, plantId), { scroll: false });
  }

  function closeDetails() {
    setPendingPlantId(null);
    router.replace(mapHref(filters), { scroll: false });
  }

  function openSearch() {
    setSearchOpen(true);
    searchDialog.current?.showModal();
  }

  const listReady = nearby !== null && nearby.key === nearbyKey;
  const listFailed = nearbyError !== null && nearbyError.key === nearbyKey;
  const listLoading = nearbyKey !== null && !listReady && !listFailed;

  const count = listReady ? nearby.value.length : null;
  const tagLabel = tags.find((tag) => tag.slug === filters.tag)?.label ?? null;
  const filterSummary = [speciesName, tagLabel].filter(Boolean).join(" · ");
  const formKey = `${filters.speciesId}|${filters.tag}`;
  const locateLabel = locating
    ? "Procurando sua localização…"
    : location
      ? "Atualizar minha localização"
      : "Perto de mim";

  return (
    <div className="relative flex h-[calc(100dvh-3.5rem-3px)] flex-col lg:flex-row">
      {/* Phones: the children of this panel are laid out by the outer column (the list
          sits under the map). Desktop: a side panel with the search on top. */}
      <div className="contents lg:flex lg:w-96 lg:shrink-0 lg:flex-col lg:border-r-3 lg:border-ink lg:bg-paper">
        <div className={`border-b-3 border-ink px-4 py-4 max-lg:hidden ${detailsOpen ? "lg:hidden" : ""}`}>
          <SearchForm key={formKey} tags={tags} filters={filters} speciesName={speciesName} autoApply />
        </div>

        <section
          aria-labelledby="nearby-heading"
          className={`z-1100 flex max-h-[45%] min-h-0 flex-col border-t-3 border-ink bg-paper max-lg:order-last lg:max-h-none lg:flex-1 lg:border-t-0 ${location && !detailsOpen ? "" : "max-lg:hidden"} ${detailsOpen ? "lg:hidden" : ""}`}
        >
          <div className="flex flex-col gap-2 px-4 pt-3 pb-3 lg:pb-2">
            <div className="flex items-center justify-between gap-3">
              <h2 id="nearby-heading" className="text-lg font-bold text-ink">
                {speciesName ? `${speciesName} perto de você` : "Pés perto de você"}
                {count !== null ? <span className="font-normal text-ink-muted"> ({count})</span> : null}
              </h2>
              <button
                type="button"
                onClick={() => setListOpen((open) => !open)}
                aria-expanded={listOpen}
                aria-controls={listId}
                className="min-h-11 shrink-0 rounded-lg px-3 text-sm font-bold text-ink underline lg:hidden"
              >
                {listOpen ? "Ver mais mapa" : "Ver lista"}
              </button>
            </div>

            <button
              type="button"
              onClick={handleNearMe}
              disabled={locating}
              aria-busy={locating}
              className="btn btn-primary min-h-12 gap-2 px-5 text-base max-lg:hidden"
            >
              <LocateIcon />
              {locateLabel}
            </button>
            {locationError ? (
              <p role="alert" className="text-sm font-medium text-danger max-lg:hidden">
                {locationError}
              </p>
            ) : (
              <p className={`text-sm text-ink-muted ${listOpen ? "" : "max-lg:hidden"}`}>
                Sua localização não é salva.
              </p>
            )}
          </div>

          <div
            id={listId}
            aria-live="polite"
            aria-busy={listLoading}
            className={`relative min-h-0 flex-1 overflow-y-auto px-4 pb-4 ${location && listOpen ? "" : "max-lg:hidden"} ${location ? "" : "lg:hidden"}`}
          >
            {listLoading ? (
              <p className="text-ink-muted">Buscando pés próximos…</p>
            ) : listFailed ? (
              <p role="alert" className="font-medium text-danger">
                {nearbyError?.value}
              </p>
            ) : (
              <NearbyList
                plants={nearby?.value ?? []}
                hrefFor={(plantId) => mapHref(filters, plantId)}
                onPick={setPendingPlantId}
                radiusKm={NEARBY_RADIUS_M / 1000}
                speciesName={speciesName}
              />
            )}
          </div>
        </section>

        {detailsOpen ? (
          <div
            ref={detailsRef}
            onKeyDown={(event) => {
              if (event.key === "Escape") closeDetails();
            }}
            className="relative z-1100 flex h-[55%] min-h-0 flex-col border-t-3 border-ink bg-paper max-lg:order-last lg:h-auto lg:flex-1 lg:border-t-0"
          >
            <button
              type="button"
              onClick={closeDetails}
              className="btn btn-secondary absolute top-3 right-3 z-10 size-11 min-h-11 p-0 text-xl"
            >
              <span aria-hidden="true">×</span>
              <span className="sr-only">Fechar detalhes</span>
            </button>
            <div
              className="relative min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-6"
              aria-busy={detailsLoading}
            >
              {detailsLoading ? <p className="pt-2 text-ink-muted">Carregando o pé…</p> : details}
            </div>
          </div>
        ) : null}
      </div>

      <div className="relative min-h-0 flex-1">
        <PlantMap
          filters={filters}
          userLocation={location}
          focus={focus}
          plantFocus={plantFocus}
          selectedPlantId={selectedId}
          onSelectPlant={selectPlant}
        />

        {/* Phones: only two controls over the map. */}
        <button
          type="button"
          onClick={openSearch}
          aria-haspopup="dialog"
          className="btn btn-secondary absolute top-3 left-3 z-10 max-w-[calc(100%-1.5rem)] justify-start rounded-full px-4 lg:hidden"
        >
          <SearchIcon />
          <span className="truncate">
            {filterSummary ? (
              <>
                <span className="sr-only">Buscar. Filtro atual: </span>
                {filterSummary}
              </>
            ) : (
              "Buscar planta"
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={handleNearMe}
          disabled={locating}
          aria-busy={locating}
          aria-label={locateLabel}
          className="btn btn-primary absolute right-3 bottom-8 z-10 size-14 rounded-full p-0 lg:hidden"
        >
          <span className={locating ? "animate-pulse" : undefined}>
            <LocateIcon />
          </span>
        </button>

        {locationError ? (
          <div
            role="alert"
            className="box absolute inset-x-3 bottom-26 z-10 flex items-start gap-2 p-3 text-sm font-medium lg:hidden"
          >
            <span className="flex-1">{locationError}</span>
            <button
              type="button"
              onClick={() => setLocationError(null)}
              className="-m-2 flex size-11 shrink-0 items-center justify-center text-lg font-bold"
            >
              <span aria-hidden="true">×</span>
              <span className="sr-only">Fechar aviso</span>
            </button>
          </div>
        ) : null}
      </div>

      <dialog
        ref={searchDialog}
        aria-labelledby={searchTitleId}
        onClose={() => setSearchOpen(false)}
        // A tap on the backdrop (outside the panel) closes it.
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(24rem,88vw)] max-w-none border-r-3 border-ink bg-paper p-0 text-ink backdrop:bg-ink/50 lg:hidden"
      >
        {searchOpen ? (
          <div className="flex flex-col gap-4 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 id={searchTitleId} className="text-2xl font-bold">
                Buscar
              </h2>
              <button
                type="button"
                onClick={() => searchDialog.current?.close()}
                className="btn btn-secondary size-11 min-h-11 p-0 text-xl"
              >
                <span aria-hidden="true">×</span>
                <span className="sr-only">Fechar</span>
              </button>
            </div>
            <SearchForm
              key={formKey}
              tags={tags}
              filters={filters}
              speciesName={speciesName}
              onApplied={() => searchDialog.current?.close()}
              autoFocus
            />
          </div>
        ) : null}
      </dialog>
    </div>
  );
}

function LocateIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth={2}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
    </svg>
  );
}
