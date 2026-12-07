import type { SupabaseClient } from "@supabase/supabase-js";

import type { NewPlant, PlantDetails } from "@/lib/validation/plant-form";
import type { Database } from "@/types/database";

import { PLANT_PHOTOS_BUCKET } from "./photos";

type Client = SupabaseClient<Database>;

export type MyPlant = Database["public"]["Functions"]["my_plants"]["Returns"][number];

/** EWKT accepted by PostgREST for geography columns. Longitude comes first. */
export function toEwktPoint(location: { lat: number; lng: number }): string {
  return `SRID=4326;POINT(${location.lng} ${location.lat})`;
}

/** Uploads one compressed photo with a random name and returns its storage path. */
export async function uploadPlantPhoto(client: Client, photo: Blob): Promise<string> {
  const path = `${crypto.randomUUID()}.webp`;
  const { error } = await client.storage.from(PLANT_PHOTOS_BUCKET).upload(path, photo, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;
  return path;
}

/** Best effort: removes uploaded files that did not end up attached to a plant. */
export async function discardPlantPhotos(client: Client, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  await client.storage.from(PLANT_PHOTOS_BUCKET).remove(paths);
}

export async function createPlant(client: Client, plant: NewPlant, photoPaths: string[]): Promise<string> {
  const { data, error } = await client.rpc("create_plant", {
    species_id: plant.speciesId,
    lat: plant.location.lat,
    lng: plant.location.lng,
    precision: plant.precision,
    is_private_property: plant.isPrivateProperty,
    // null clears the notes; the generated type does not know the SQL accepts it.
    notes: plant.notes as string,
    photo_paths: photoPaths,
  });
  if (error) throw error;
  return data;
}

export async function fetchMyPlants(client: Client): Promise<MyPlant[]> {
  const { data, error } = await client.rpc("my_plants");
  if (error) throw error;
  return data ?? [];
}

/** Less than this (~10 cm) counts as "not moved": map round trips add tiny float noise. */
const MOVE_EPSILON_DEG = 1e-6;

export function hasMoved(from: { lat: number; lng: number }, to: { lat: number; lng: number }): boolean {
  return Math.abs(from.lat - to.lat) > MOVE_EPSILON_DEG || Math.abs(from.lng - to.lng) > MOVE_EPSILON_DEG;
}

/**
 * Sends the location only when it really moved. Any change to the location
 * makes the database draw a new public point for approximate plants, and
 * several public points around the same place could be averaged to find it.
 */
export async function updatePlant(
  client: Client,
  plantId: string,
  details: PlantDetails,
  savedLocation: { lat: number; lng: number },
): Promise<void> {
  const { error } = await client
    .from("plants")
    .update({
      ...(hasMoved(savedLocation, details.location) ? { location: toEwktPoint(details.location) } : {}),
      precision: details.precision,
      is_private_property: details.isPrivateProperty,
      notes: details.notes,
    })
    .eq("id", plantId);
  if (error) throw error;
}

/** Soft delete: the plant disappears from the map, the row stays for moderation history. */
export async function removePlant(client: Client, plantId: string): Promise<void> {
  const { error } = await client.from("plants").update({ status: "removed" }).eq("id", plantId);
  if (error) throw error;
}
