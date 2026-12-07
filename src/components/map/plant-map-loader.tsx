"use client";

import dynamic from "next/dynamic";

// Leaflet touches `window` on import, so the map only renders in the browser.
export const PlantMap = dynamic(() => import("./plant-map"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      className="flex h-[60dvh] min-h-80 w-full items-center justify-center rounded-xl border border-ink/15 bg-leaf-50 text-ink-muted"
    >
      Carregando mapa…
    </div>
  ),
});

export type { MapFocus } from "./plant-map";

export const LocationPicker = dynamic(() => import("./location-picker"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      className="flex h-[55dvh] min-h-72 w-full items-center justify-center rounded-xl border border-ink/15 bg-leaf-50 text-ink-muted"
    >
      Carregando mapa…
    </div>
  ),
});

export type { PickedLocation, PickerFocus } from "./location-picker";
