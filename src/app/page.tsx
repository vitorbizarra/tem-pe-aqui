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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:py-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-balance text-leaf-900 sm:text-3xl">
          Encontre o pé de planta mais perto de você
        </h1>
        <p className="max-w-prose text-ink-muted">
          Arruda, boldo, aroeira, ora-pro-nóbis, pitanga… Veja onde tem um pé perto de você e cadastre os que
          você conhece. É aberto e gratuito.
        </p>
      </div>

      <div className="flex max-w-xl flex-col gap-3">
        <SpeciesSearch filters={finalFilters} selectedSpeciesName={speciesName} />
      </div>
      <TagFilter tags={tags} filters={finalFilters} />

      <PlantExplorer filters={finalFilters} speciesName={speciesName} />
    </div>
  );
}

function rank(order: string[], slug: string): number {
  const index = order.indexOf(slug);
  return index === -1 ? order.length : index;
}
