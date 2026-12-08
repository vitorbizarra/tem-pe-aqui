import type { SupabaseClient } from "@supabase/supabase-js";

import type { Bounds } from "@/lib/geo/bounds";
import type { MapFilters } from "@/lib/validation/map-filters";
import type { Database } from "@/types/database";

type Client = SupabaseClient<Database>;
type Functions = Database["public"]["Functions"];

export type SpeciesMatch = Functions["search_species"]["Returns"][number];
export type MapPlant = Functions["plants_in_bbox"]["Returns"][number];
export type NearbyPlant = Functions["nearby_plants"]["Returns"][number];
export type PlantDetail = Functions["get_plant"]["Returns"][number];

/** Server-side cap of plants_in_bbox; reaching it means the view is truncated. */
export const BBOX_LIMIT = 500;

export async function searchSpecies(client: Client, query: string): Promise<SpeciesMatch[]> {
  const { data, error } = await client.rpc("search_species", { query });
  if (error) throw error;
  return data ?? [];
}

export async function fetchPlantsInBounds(
  client: Client,
  bounds: Bounds,
  filters: MapFilters,
): Promise<{ plants: MapPlant[]; truncated: boolean }> {
  const { data, error } = await client.rpc("plants_in_bbox", {
    min_lat: bounds.minLat,
    min_lng: bounds.minLng,
    max_lat: bounds.maxLat,
    max_lng: bounds.maxLng,
    filter_species_id: filters.speciesId ?? undefined,
    filter_tag: filters.tag ?? undefined,
  });
  if (error) throw error;
  const plants = data ?? [];
  return { plants, truncated: plants.length >= BBOX_LIMIT };
}

export async function fetchNearbyPlants(
  client: Client,
  origin: { lat: number; lng: number },
  filters: MapFilters,
  options: { radiusM?: number; maxResults?: number } = {},
): Promise<NearbyPlant[]> {
  const { data, error } = await client.rpc("nearby_plants", {
    // null means "any species" in SQL; the generated type marks the
    // argument as a required string because it has no default.
    filter_species_id: filters.speciesId as string,
    origin_lat: origin.lat,
    origin_lng: origin.lng,
    radius_m: options.radiusM ?? 10000,
    max_results: options.maxResults ?? 30,
    filter_tag: filters.tag ?? undefined,
  });
  if (error) throw error;
  return data ?? [];
}

export async function fetchPlant(client: Client, plantId: string): Promise<PlantDetail | null> {
  const { data, error } = await client.rpc("get_plant", { plant_id: plantId });
  if (error) throw error;
  return data?.[0] ?? null;
}
