export type Bounds = {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Leaflet reports longitudes beyond ±180 when the world wraps, and latitudes
 * slightly beyond ±90 at low zoom. The plants_in_bbox RPC rejects those, so
 * clamp to valid ranges. Rounds to ~1 m to keep requests cache-friendly.
 */
export function normalizeBounds(bounds: Bounds): Bounds {
  const round = (value: number) => Math.round(value * 1e5) / 1e5;
  return {
    minLat: round(clamp(bounds.minLat, -90, 90)),
    minLng: round(clamp(bounds.minLng, -180, 180)),
    maxLat: round(clamp(bounds.maxLat, -90, 90)),
    maxLng: round(clamp(bounds.maxLng, -180, 180)),
  };
}

/** Stable key for a bounds + filters request, used to skip duplicate fetches. */
export function boundsKey(bounds: Bounds, ...extra: (string | null)[]): string {
  return [bounds.minLat, bounds.minLng, bounds.maxLat, bounds.maxLng, ...extra].join("|");
}
