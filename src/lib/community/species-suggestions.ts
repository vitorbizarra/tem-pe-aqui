import type { SupabaseClient } from "@supabase/supabase-js";

import type { SpeciesSuggestion } from "@/lib/validation/species-suggestion";
import type { Database } from "@/types/database";

type Client = SupabaseClient<Database>;

export type MySuggestion = {
  id: string;
  main_common_name: string;
  scientific_name: string | null;
  created_at: string;
};

export async function suggestSpecies(client: Client, suggestion: SpeciesSuggestion): Promise<string> {
  const { data, error } = await client.rpc("suggest_species", {
    main_common_name: suggestion.mainCommonName,
    scientific_name: suggestion.scientificName ?? undefined,
    other_names: suggestion.otherNames,
    tag_slugs: suggestion.tagSlugs,
    description: suggestion.description ?? undefined,
  });
  if (error) throw error;
  return data;
}

/** The user's suggestions still waiting for an admin (RLS lets suggesters read their own). */
export async function fetchMyPendingSuggestions(client: Client, userId: string): Promise<MySuggestion[]> {
  const { data, error } = await client
    .from("species")
    .select("id, main_common_name, scientific_name, created_at")
    .eq("suggested_by", userId)
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
