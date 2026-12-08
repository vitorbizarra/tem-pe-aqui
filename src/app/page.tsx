import type { Metadata } from "next";
import { cache } from "react";

import { PlantDetails } from "@/components/plant/plant-details";
import { PlantExplorer } from "@/components/plant/plant-explorer";
import type { Tag } from "@/components/search/search-form";
import { getCurrentUser } from "@/lib/auth/session";
import { fetchRecentReportKinds, type ReportKind } from "@/lib/community/reports";
import { fetchPlant } from "@/lib/plants/queries";
import { createClient } from "@/lib/supabase/server";
import { parseMapFilters, parsePlantParam } from "@/lib/validation/map-filters";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Display order of the usage chips (the tags table has no order column). */
const TAG_ORDER = ["cha", "tempero", "panc", "fruta", "medicinal", "religioso", "ornamental"];

/** The plant in ?pe=, once per request (metadata and page share it). */
const loadPlant = cache(async (plantId: string | null) => {
  if (!plantId) return null;
  return fetchPlant(await createClient(), plantId);
});

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const plant = await loadPlant(parsePlantParam(params));
  if (plant) return { title: `Pé de ${plant.species_name}` };
  const filters = parseMapFilters(params);
  if (!filters.speciesId) return {};
  const supabase = await createClient();
  const { data } = await supabase
    .from("species")
    .select("main_common_name")
    .eq("id", filters.speciesId)
    .maybeSingle();
  return data ? { title: { absolute: `Onde tem ${data.main_common_name} · Tem Pé Aqui` } } : {};
}

export default async function HomePage({ searchParams }: Props) {
  const params = await searchParams;
  const filters = parseMapFilters(params);
  const supabase = await createClient();

  const [tagsResult, speciesResult, plant] = await Promise.all([
    supabase.from("tags").select("slug, label"),
    filters.speciesId
      ? supabase.from("species").select("main_common_name").eq("id", filters.speciesId).maybeSingle()
      : Promise.resolve({ data: null }),
    loadPlant(parsePlantParam(params)),
  ]);

  const tags: Tag[] = (tagsResult.data ?? []).toSorted(
    (a, b) => rank(TAG_ORDER, a.slug) - rank(TAG_ORDER, b.slug),
  );
  const speciesName = speciesResult.data?.main_common_name ?? null;
  // An unknown or hidden species id behaves like no species filter.
  const effectiveFilters = speciesName ? filters : { ...filters, speciesId: null };
  const tagIsKnown = effectiveFilters.tag === null || tags.some((tag) => tag.slug === effectiveFilters.tag);
  const finalFilters = tagIsKnown ? effectiveFilters : { ...effectiveFilters, tag: null };

  let details: React.ReactNode = null;
  if (plant) {
    const user = await getCurrentUser();
    const isPublic = plant.status === "active" || plant.status === "uncertain";
    const sentRecently: Set<ReportKind> =
      user && isPublic ? await fetchRecentReportKinds(supabase, plant.id) : new Set();
    details = (
      <PlantDetails
        key={plant.id}
        plant={plant}
        user={user}
        sentRecently={sentRecently}
        justCreated={params.novo === "1"}
        headingId="plant-details-heading"
      />
    );
  }

  return (
    <>
      <h1 className="sr-only">Encontre o pé de planta mais perto de você</h1>
      <PlantExplorer
        filters={finalFilters}
        speciesName={speciesName}
        tags={tags}
        selectedPlant={
          plant
            ? { id: plant.id, lat: plant.lat, lng: plant.lng, approximate: plant.precision === "approximate" }
            : null
        }
        details={details}
      />
    </>
  );
}

function rank(order: string[], slug: string): number {
  const index = order.indexOf(slug);
  return index === -1 ? order.length : index;
}
