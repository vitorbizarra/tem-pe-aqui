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
  ZoomControl,
} from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";

import { boundsKey, normalizeBounds } from "@/lib/geo/bounds";
import type { Coordinates } from "@/lib/geo/geolocation";
import { fetchPlantsInBounds, type MapPlant } from "@/lib/plants/queries";
import { createClient } from "@/lib/supabase/client";
import type { MapFilters } from "@/lib/validation/map-filters";

import { plantIcon } from "./plant-icon";

/** Brazil, south-west and north-east corners: the initial view fits the whole country on any screen. */
const BRAZIL_BOUNDS: [[number, number], [number, number]] = [
  [-33.8, -74],
  [5.3, -34.8],
];
const APPROXIMATE_RADIUS_M = 250;
const FETCH_DEBOUNCE_MS = 300;
const AREA_MIN_ZOOM = 14;

export type MapFocus = {
  lat: number;
  lng: number;
  zoom: number;
  /** Changes on every request, so asking twice for the same place still moves the map. */
  key: number | string;
  /** Only zoom in: keep the current zoom when it is already closer. */
  atLeast?: boolean;
};

type Props = {
  filters: MapFilters;
  userLocation: Coordinates | null;
  focus: MapFocus | null;
  /** Centers the picked plant. Separate from `focus` so either one can move the map. */
  plantFocus: MapFocus | null;
  selectedPlantId: string | null;
  onSelectPlant: (plantId: string) => void;
};

export default function PlantMap({
  filters,
  userLocation,
  focus,
  plantFocus,
  selectedPlantId,
  onSelectPlant,
}: Props) {
  return (
    <div className="relative isolate h-full w-full">
      <MapContainer
        bounds={BRAZIL_BOUNDS}
        minZoom={3}
        scrollWheelZoom
        zoomControl={false}
        className="h-full w-full"
        aria-label="Mapa com os pés cadastrados"
      >
        {/* Top left is under the floating search on phones. */}
        <ZoomControl position="bottomright" />
        <ResizeWatcher />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <PlantsLayer filters={filters} selectedPlantId={selectedPlantId} onSelectPlant={onSelectPlant} />
        {userLocation ? <UserLocationLayer location={userLocation} /> : null}
        <FocusController focus={focus} />
        <FocusController focus={plantFocus} />
      </MapContainer>
    </div>
  );
}

type LoadState = {
  plants: MapPlant[];
  truncated: boolean;
  status: "idle" | "loading" | "error";
};

function PlantsLayer({
  filters,
  selectedPlantId,
  onSelectPlant,
}: {
  filters: MapFilters;
  selectedPlantId: string | null;
  onSelectPlant: (plantId: string) => void;
}) {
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

  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ moveend: scheduleLoad, zoomend: () => setZoom(map.getZoom()) });

  // Initial load and reload when filters change.
  useEffect(() => {
    scheduleLoad();
    return () => window.clearTimeout(timer.current);
  }, [scheduleLoad]);

  // The 250 m area only makes sense close up; farther out the badge icon is enough.
  const showAreas = zoom >= AREA_MIN_ZOOM;

  return (
    <>
      <MarkerClusterGroup chunkedLoading>
        {state.plants.map((plant) => {
          const uncertain = plant.status === "uncertain";
          const approximate = plant.precision === "approximate";
          return (
            <Marker
              key={plant.id}
              position={[plant.lat, plant.lng]}
              icon={plantIcon({ uncertain, approximate, selected: plant.id === selectedPlantId })}
              zIndexOffset={plant.id === selectedPlantId ? 1000 : 0}
              title={approximate ? `${plant.species_name} (localização aproximada)` : plant.species_name}
              alt={`Ver pé de ${plant.species_name}`}
              // Leaflet markers take Enter as a click, so this also works from the keyboard.
              eventHandlers={{ click: () => onSelectPlant(plant.id) }}
            />
          );
        })}
      </MarkerClusterGroup>

      {showAreas
        ? state.plants
            .filter((plant) => plant.precision === "approximate")
            .map((plant) => {
              const uncertain = plant.status === "uncertain";
              return (
                <Circle
                  key={plant.id}
                  center={[plant.lat, plant.lng]}
                  radius={APPROXIMATE_RADIUS_M}
                  interactive={false}
                  pathOptions={{
                    color: "#121212",
                    fillColor: uncertain ? "#9e9e9e" : "#4fcf72",
                    fillOpacity: uncertain ? 0.15 : 0.25,
                    weight: 2,
                    dashArray: "6 6",
                  }}
                />
              );
            })
        : null}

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
      className="pointer-events-none absolute inset-x-0 top-18 z-1000 flex justify-center px-2 lg:top-3"
    >
      {message ? (
        <span className="rounded-full border-2 border-ink bg-mint px-4 py-2 text-sm font-bold text-ink shadow-brutal-sm">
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

/** The map shrinks when the list opens; Leaflet only notices window resizes on its own. */
function ResizeWatcher() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

function FocusController({ focus }: { focus: MapFocus | null }) {
  const map = useMap();
  useEffect(() => {
    if (!focus) return;
    // A panel may have just resized the map: center on its new size.
    map.invalidateSize({ pan: false });
    const zoom = focus.atLeast ? Math.max(map.getZoom(), focus.zoom) : focus.zoom;
    map.flyTo([focus.lat, focus.lng], zoom, { duration: 0.8 });
  }, [map, focus]);
  return null;
}
