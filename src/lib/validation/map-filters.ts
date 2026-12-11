import { z } from "zod";

/** Filters shared by the URL, the map and the "near me" list. */
export type MapFilters = {
  speciesId: string | null;
  tag: string | null;
};

type RawParams = Record<string, string | string[] | undefined> | URLSearchParams;

const speciesIdSchema = z.uuid();
const tagSchema = z.string().regex(/^[a-z]{2,20}$/);

function read(params: RawParams, key: string): string | undefined {
  if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Reads ?especie=<uuid>&uso=<tag> from the URL. Invalid values are dropped
 * instead of throwing: a broken link should show the unfiltered map.
 */
export function parseMapFilters(params: RawParams): MapFilters {
  const species = speciesIdSchema.safeParse(read(params, "especie"));
  const tag = tagSchema.safeParse(read(params, "uso"));
  return {
    speciesId: species.success ? species.data : null,
    tag: tag.success ? tag.data : null,
  };
}

/** Inverse of parseMapFilters: "?especie=…&uso=…" or "" when no filter is set. */
export function mapFiltersToQuery(filters: MapFilters): string {
  const params = new URLSearchParams();
  if (filters.speciesId) params.set("especie", filters.speciesId);
  if (filters.tag) params.set("uso", filters.tag);
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** Reads ?pe=<uuid>: the plant whose details are open over the map. */
export function parsePlantParam(params: RawParams): string | null {
  const plant = speciesIdSchema.safeParse(read(params, "pe"));
  return plant.success ? plant.data : null;
}

/** Map URL with the given filters and, optionally, a plant's details open. */
export function mapHref(filters: MapFilters, plantId: string | null = null): string {
  const query = mapFiltersToQuery(filters);
  if (!plantId) return `/mapa${query}`;
  return `/mapa${query}${query ? "&" : "?"}pe=${plantId}`;
}

/** Link to a plant: the map with its details open. */
export function plantHref(plantId: string): string {
  return mapHref({ speciesId: null, tag: null }, plantId);
}
