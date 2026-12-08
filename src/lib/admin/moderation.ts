import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";
import type { SpeciesSuggestion } from "@/lib/validation/species-suggestion";

type Client = SupabaseClient<Database>;
type Functions = Database["public"]["Functions"];

export type ReviewQueueItem = Functions["admin_review_queue"]["Returns"][number];
export type PendingSpecies = Functions["admin_pending_species"]["Returns"][number];

export type PlantReviewAction = "restore" | "change_species" | "remove";
export type SpeciesReviewAction = "approve" | "reject";

export async function fetchReviewQueue(client: Client): Promise<ReviewQueueItem[]> {
  const { data, error } = await client.rpc("admin_review_queue");
  if (error) throw error;
  return data ?? [];
}

export async function fetchPendingSpecies(client: Client): Promise<PendingSpecies[]> {
  const { data, error } = await client.rpc("admin_pending_species");
  if (error) throw error;
  return data ?? [];
}

export async function resolvePlantReview(
  client: Client,
  plantId: string,
  action: PlantReviewAction,
  newSpeciesId?: string,
): Promise<void> {
  const { error } = await client.rpc("resolve_plant_review", {
    plant_id: plantId,
    action,
    new_species_id: newSpeciesId,
  });
  if (error) throw error;
}

export async function reviewSpecies(
  client: Client,
  speciesId: string,
  action: SpeciesReviewAction,
): Promise<void> {
  const { error } = await client.rpc("review_species", { species_id: speciesId, action });
  if (error) throw error;
}

/** Admins fix a pending suggestion before approving it. Empty fields clear the value. */
export async function updateSpeciesSuggestion(
  client: Client,
  speciesId: string,
  species: SpeciesSuggestion,
): Promise<void> {
  const { error } = await client.rpc("update_species_suggestion", {
    species_id: speciesId,
    main_common_name: species.mainCommonName,
    scientific_name: species.scientificName ?? "",
    other_names: species.otherNames,
    tag_slugs: species.tagSlugs,
    description: species.description ?? "",
  });
  if (error) throw error;
}
