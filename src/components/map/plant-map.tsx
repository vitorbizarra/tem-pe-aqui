"use client";

import "leaflet/dist/leaflet.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.Default.css";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";

import { boundsKey, normalizeBounds } from "@/lib/geo/bounds";
import type { Coordinates } from "@/lib/geo/geolocation";
import { fetchPlantsInBounds, type MapPlant } from "@/lib/plants/queries";
import { createClient } from "@/lib/supabase/client";
import type { MapFilters } from "@/lib/validation/map-filters";

import { plantIcon } from "./plant-icon";
import { PlantPopupContent } from "./plant-popup";

/** Brazil, south-west and north-east corners: the initial view fits the whole country on any screen. */
const BRAZIL_BOUNDS: [[number, number], [number, number]] = [
  [-33.8, -74],
  [5.3, -34.8],
];
const APPROXIMATE_RADIUS_M = 250;
const FETCH_DEBOUNCE_MS = 300;

export type MapFocus = { lat: number; lng: number; zoom: number; key: number };

type Props = {
  filters: MapFilters;
  userLocation: Coordinates | null;
  focus: MapFocus | null;
};

export default function PlantMap({ filters, userLocation, focus }: Props) {
  return (
    <div className="relative isolate">
      <MapContainer
        bounds={BRAZIL_BOUNDS}
        minZoom={3}
        scrollWheelZoom
        className="h-[60dvh] min-h-80 w-full rounded-xl border border-ink/15"
        aria-label="Mapa com os pés cadastrados"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <PlantsLayer filters={filters} />
        {userLocation ? <UserLocationLayer location={userLocation} /> : null}
        <FocusController focus={focus} />
      </MapContainer>
    </div>
  );
}

type LoadState = {
  plants: MapPlant[];
  truncated: boolean;
  status: "idle" | "loading" | "error";
};

function PlantsLayer({ filters }: { filters: MapFilters }) {
  const map = useMap();
  const [state, setState] = useState<LoadState>({ plants: [], truncated: false, status: "idle" });
  const lastKey = useRef<string | null>(null);
  const requestId = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  const scheduleLoad = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      const raw = map.getBounds();
      const bounds = normalizeBounds({
        minLat: raw.getSouth(),
        minLng: raw.getWest(),
        maxLat: raw.getNorth(),
        maxLng: raw.getEast(),
      });
      const key = boundsKey(bounds, filters.speciesId, filters.tag);
      if (key === lastKey.current) return;
      lastKey.current = key;

      const current = ++requestId.current;
      setState((previous) => ({ ...previous, status: "loading" }));
      try {
        const result = await fetchPlantsInBounds(createClient(), bounds, filters);
        if (current !== requestId.current) return;
        setState({ ...result, status: "idle" });
      } catch {
        if (current !== requestId.current) return;
        lastKey.current = null; // allow retry on the next move
        setState((previous) => ({ ...previous, status: "error" }));
      }
    }, FETCH_DEBOUNCE_MS);
  }, [map, filters]);

  useMapEvents({ moveend: scheduleLoad });

  // Initial load and reload when filters change.
  useEffect(() => {
    scheduleLoad();
    return () => window.clearTimeout(timer.current);
  }, [scheduleLoad]);

  const exact = state.plants.filter((plant) => plant.precision === "exact");
  const approximate = state.plants.filter((plant) => plant.precision === "approximate");

  return (
    <>
      <MarkerClusterGroup chunkedLoading>
        {exact.map((plant) => (
          <Marker
            key={plant.id}
            position={[plant.lat, plant.lng]}
            icon={plantIcon(plant.status === "uncertain")}
            title={plant.species_name}
            alt={plant.species_name}
          >
            <Popup>
              <PlantPopupContent plant={plant} />
            </Popup>
          </Marker>
        ))}
      </MarkerClusterGroup>

      {approximate.map((plant) => {
        const uncertain = plant.status === "uncertain";
        return (
          <Circle
            key={plant.id}
            center={[plant.lat, plant.lng]}
            radius={APPROXIMATE_RADIUS_M}
            pathOptions={{
              color: uncertain ? "#7d8a80" : "#23642d",
              fillColor: uncertain ? "#7d8a80" : "#2f7d3a",
              fillOpacity: uncertain ? 0.08 : 0.18,
              weight: 2,
              dashArray: uncertain ? "6 6" : undefined,
            }}
          >
            <Popup>
              <PlantPopupContent plant={plant} />
            </Popup>
          </Circle>
        );
      })}

      <MapNotice state={state} />
    </>
  );
}

function MapNotice({ state }: { state: LoadState }) {
  let message: string | null = null;
  if (state.status === "loading") message = "Carregando pés…";
  else if (state.status === "error")
    message = "Não foi possível carregar os pés. Mova o mapa para tentar de novo.";
  else if (state.truncated) message = "Muitos pés nesta área. Aproxime o mapa para ver todos.";

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 top-2 z-1000 flex justify-center px-2"
    >
      {message ? (
        <span className="rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-ink shadow">
          {message}
        </span>
      ) : null}
    </div>
  );
}

function UserLocationLayer({ location }: { location: Coordinates }) {
  return (
    <>
      {location.accuracy > 30 ? (
        <Circle
          center={[location.lat, location.lng]}
          radius={Math.min(location.accuracy, 2000)}
          interactive={false}
          pathOptions={{ color: "#1d4ed8", weight: 1, fillOpacity: 0.08 }}
        />
      ) : null}
      <CircleMarker
        center={[location.lat, location.lng]}
        radius={8}
        pathOptions={{ color: "#ffffff", weight: 3, fillColor: "#1d4ed8", fillOpacity: 1 }}
      >
        <Popup>Você está aqui</Popup>
      </CircleMarker>
    </>
  );
}

function FocusController({ focus }: { focus: MapFocus | null }) {
  const map = useMap();
  useEffect(() => {
    if (focus) map.flyTo([focus.lat, focus.lng], focus.zoom, { duration: 0.8 });
  }, [map, focus]);
  return null;
}
