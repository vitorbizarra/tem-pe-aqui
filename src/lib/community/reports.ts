import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

type Client = SupabaseClient<Database>;

export const REPORT_KINDS = ["confirmed", "not_found", "wrong_species"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Which reports the person can send now. The database allows one report of
 * each kind per person per plant every 24 h. Owners only confirm: if their
 * plant is gone or the species is wrong, they remove it instead.
 */
export function availableReports({
  isOwner,
  sentRecently,
}: {
  isOwner: boolean;
  sentRecently: ReadonlySet<ReportKind>;
}): ReportKind[] {
  const allowed: ReportKind[] = isOwner ? ["confirmed"] : [...REPORT_KINDS];
  return allowed.filter((kind) => !sentRecently.has(kind));
}

/** Kinds the current user reported for this plant in the last 24 h (RLS shows only their own). */
export async function fetchRecentReportKinds(
  client: Client,
  plantId: string,
  now: Date = new Date(),
): Promise<Set<ReportKind>> {
  const { data, error } = await client
    .from("plant_reports")
    .select("kind")
    .eq("plant_id", plantId)
    .gt("created_at", new Date(now.getTime() - DAY_MS).toISOString());
  if (error) throw error;
  return new Set((data ?? []).map((row) => row.kind as ReportKind));
}

export async function sendReport(client: Client, plantId: string, kind: ReportKind): Promise<void> {
  const { error } = await client.from("plant_reports").insert({ plant_id: plantId, kind });
  if (error) throw error;
}
