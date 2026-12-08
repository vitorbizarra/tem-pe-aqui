import type { Metadata } from "next";

import { PlantExplorer } from "@/components/plant/plant-explorer";
import { SpeciesSearch } from "@/components/search/species-search";
import { TagFilter, type Tag } from "@/components/search/tag-filter";
import { createClient } from "@/lib/supabase/server";
import { parseMapFilters } from "@/lib/validation/map-filters";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Display order of the usage chips (the tags table has no order column). */
const TAG_ORDER = ["cha", "tempero", "panc", "fruta", "medicinal", "religioso", "ornamental"];

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const filters = parseMapFilters(await searchParams);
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
  const filters = parseMapFilters(await searchParams);
  const supabase = await createClient();

  const [tagsResult, speciesResult] = await Promise.all([
    supabase.from("tags").select("slug, label"),
    filters.speciesId
      ? supabase.from("species").select("main_common_name").eq("id", filters.speciesId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const tags: Tag[] = (tagsResult.data ?? []).toSorted(
    (a, b) => rank(TAG_ORDER, a.slug) - rank(TAG_ORDER, b.slug),
  );
  const speciesName = speciesResult.data?.main_common_name ?? null;
  // An unknown or hidden species id behaves like no species filter.
  const effectiveFilters = speciesName ? filters : { ...filters, speciesId: null };
  const tagIsKnown = effectiveFilters.tag === null || tags.some((tag) => tag.slug === effectiveFilters.tag);
  const finalFilters = tagIsKnown ? effectiveFilters : { ...effectiveFilters, tag: null };

  return (
    <>
      <h1 className="sr-only">Encontre o pé de planta mais perto de você</h1>
      <PlantExplorer
        filters={finalFilters}
        speciesName={speciesName}
        search={
          <>
            <SpeciesSearch filters={finalFilters} selectedSpeciesName={speciesName} />
            <TagFilter tags={tags} filters={finalFilters} />
          </>
        }
      />
    </>
  );
}

function rank(order: string[], slug: string): number {
  const index = order.indexOf(slug);
  return index === -1 ? order.length : index;
}
