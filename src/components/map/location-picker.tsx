"use client";

import "leaflet/dist/leaflet.css";

import { useEffect } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";

export type PickedLocation = { lat: number; lng: number; zoom: number };
export type PickerFocus = { lat: number; lng: number; zoom: number; key: number };

type Props = {
  /** Starting point (editing an existing plant). Without it the map shows Brazil. */
  initial: { lat: number; lng: number; zoom?: number } | null;
  focus: PickerFocus | null;
  onChange: (location: PickedLocation) => void;
};

const BRAZIL_BOUNDS: [[number, number], [number, number]] = [
  [-33.8, -74],
  [5.3, -34.8],
];

/**
 * The marked point is always the map center, shown by a fixed pin. People
 * move the map (drag, tap or keyboard arrows) instead of dragging a marker,
 * which also works without a mouse or touch.
 */
export default function LocationPicker({ initial, focus, onChange }: Props) {
  return (
    <div className="relative isolate">
      <MapContainer
        {...(initial
          ? { center: [initial.lat, initial.lng], zoom: initial.zoom ?? 18 }
          : { bounds: BRAZIL_BOUNDS })}
        minZoom={3}
        maxZoom={19}
        scrollWheelZoom
        className="h-[55dvh] min-h-72 w-full rounded-xl border-3 border-ink shadow-brutal"
        aria-label="Mapa para marcar onde fica o pé. Mova o mapa até o pino ficar em cima da planta."
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <CenterTracker onChange={onChange} />
        <FocusController focus={focus} />
      </MapContainer>

      {/* Fixed pin: its tip marks the map center. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-1000 flex items-center justify-center"
      >
        <svg viewBox="0 0 32 40" width="40" height="50" className="-translate-y-[25px] drop-shadow">
          <path
            d="M16 1C7.7 1 1 7.5 1 15.6 1 26.4 16 39 16 39s15-12.6 15-23.4C31 7.5 24.3 1 16 1z"
            fill="#ff7a6b"
            stroke="#121212"
            strokeWidth="2.5"
          />
          <circle cx="16" cy="15.5" r="5" fill="#121212" />
        </svg>
      </div>
    </div>
  );
}

function CenterTracker({ onChange }: { onChange: Props["onChange"] }) {
  const map = useMap();

  useEffect(() => {
    const center = map.getCenter();
    onChange({ lat: center.lat, lng: center.lng, zoom: map.getZoom() });
    // Report the starting point once; later changes come from map events.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  useMapEvents({
    moveend: () => {
      const center = map.getCenter().wrap();
      onChange({ lat: center.lat, lng: center.lng, zoom: map.getZoom() });
    },
    click: (event) => map.panTo(event.latlng),
  });
  return null;
}

function FocusController({ focus }: { focus: PickerFocus | null }) {
  const map = useMap();
  useEffect(() => {
    if (focus) map.flyTo([focus.lat, focus.lng], focus.zoom, { duration: 0.8 });
  }, [map, focus]);
  return null;
}
