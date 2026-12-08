"use client";

import { useEffect, useId, useState, type ReactNode } from "react";

import { PlantMap, type MapFocus } from "@/components/map/plant-map-loader";
import { getCurrentPosition, GeolocationFailure, type Coordinates } from "@/lib/geo/geolocation";
import { fetchNearbyPlants, type NearbyPlant } from "@/lib/plants/queries";
import { createClient } from "@/lib/supabase/client";
import type { MapFilters } from "@/lib/validation/map-filters";

import { NearbyList } from "./nearby-list";

const NEARBY_RADIUS_M = 10000;
const NEAR_ME_ZOOM = 15;

type Props = {
  filters: MapFilters;
  speciesName: string | null;
  /** Search and usage filters, rendered on the server. */
  search: ReactNode;
};

type Keyed<T> = { key: string; value: T };

/**
 * Full-screen map with the search on top and the "near me" list below
 * (phones) or in a side panel (desktop). Location is requested only when
 * the user taps the button.
 */
export function PlantExplorer({ filters, speciesName, search }: Props) {
  const listId = useId();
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

  const listReady = nearby !== null && nearby.key === nearbyKey;
  const listFailed = nearbyError !== null && nearbyError.key === nearbyKey;
  const listLoading = nearbyKey !== null && !listReady && !listFailed;

  const count = listReady ? nearby.value.length : null;

  return (
    <div className="relative flex h-[calc(100dvh-3.5rem-1px)] flex-col lg:flex-row">
      {/* Phones: the children of this panel are laid out by the outer column (search floats
          over the map, the list sits under it). Desktop: a side panel. */}
      <div className="contents lg:flex lg:w-96 lg:shrink-0 lg:flex-col lg:border-r lg:border-ink/15 lg:bg-paper">
        <div className="absolute inset-x-0 top-0 z-1100 p-2 lg:static lg:z-auto lg:p-0">
          <div className="flex flex-col gap-2 rounded-2xl bg-white/95 px-4 py-3 shadow-lg backdrop-blur lg:rounded-none lg:bg-transparent lg:shadow-none lg:backdrop-blur-none">
            {search}
          </div>
        </div>

        <section
          aria-labelledby="nearby-heading"
          className="z-1100 flex max-h-[45%] min-h-0 flex-col border-t border-ink/15 bg-paper shadow-[0_-4px_12px_rgb(0_0_0/0.08)] max-lg:order-last lg:max-h-none lg:flex-1 lg:border-t-0 lg:shadow-none"
        >
          <div className="flex flex-col gap-2 px-4 pt-3 pb-3 lg:pb-2">
            <div className="flex items-center justify-between gap-3">
              <h2 id="nearby-heading" className="text-base font-bold text-leaf-900 lg:text-lg">
                {speciesName ? `${speciesName} perto de você` : "Pés perto de você"}
                {count !== null ? <span className="font-normal text-ink-muted"> ({count})</span> : null}
              </h2>
              {location ? (
                <button
                  type="button"
                  onClick={() => setListOpen((open) => !open)}
                  aria-expanded={listOpen}
                  aria-controls={listId}
                  className="min-h-11 rounded-lg px-3 text-sm font-semibold text-leaf-700 underline lg:hidden"
                >
                  {listOpen ? "Ver mais mapa" : "Ver lista"}
                </button>
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleNearMe}
              disabled={locating}
              aria-busy={locating}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-leaf-700 px-5 text-base font-semibold text-white hover:bg-leaf-800 disabled:cursor-wait disabled:opacity-80"
            >
              <LocateIcon />
              {locating
                ? "Procurando sua localização…"
                : location
                  ? "Atualizar minha localização"
                  : "Perto de mim"}
            </button>
            {locationError ? (
              <p role="alert" className="text-sm font-medium text-danger">
                {locationError}
              </p>
            ) : !location ? (
              <p className="text-sm text-ink-muted">
                Mostra os pés mais próximos. Sua localização não é salva.
              </p>
            ) : null}
          </div>

          <div
            id={listId}
            aria-live="polite"
            aria-busy={listLoading}
            className={`min-h-0 flex-1 overflow-y-auto px-4 pb-4 ${location && listOpen ? "" : "max-lg:hidden"} ${location ? "" : "lg:hidden"}`}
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
                radiusKm={NEARBY_RADIUS_M / 1000}
                speciesName={speciesName}
              />
            )}
          </div>
        </section>
      </div>

      <div className="relative min-h-0 flex-1">
        <PlantMap filters={filters} userLocation={location} focus={focus} />
      </div>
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
