"use client";

import { useEffect, useState } from "react";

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
};

type Keyed<T> = { key: string; value: T };

/** Map + "near me" list. Location is requested only when the user taps the button. */
export function PlantExplorer({ filters, speciesName }: Props) {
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

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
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
          ) : null}
        </div>

        <PlantMap filters={filters} userLocation={location} focus={focus} />
      </div>

      <section aria-labelledby="nearby-heading" className="flex flex-col gap-3">
        <h2 id="nearby-heading" className="text-lg font-bold text-leaf-900">
          {speciesName ? `${speciesName} perto de você` : "Pés perto de você"}
        </h2>

        <div aria-live="polite" aria-busy={listLoading}>
          {!location ? (
            <p className="text-ink-muted">
              Toque em <strong>Perto de mim</strong> para ver os pés mais próximos, do mais perto ao mais
              longe. Sua localização é usada só para essa busca e não é salva.
            </p>
          ) : listLoading ? (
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
