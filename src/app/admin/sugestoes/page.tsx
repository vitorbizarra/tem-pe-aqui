import type { Metadata } from "next";

import { AdminNav } from "@/components/admin/admin-nav";
import { SpeciesEdit } from "@/components/admin/species-edit";
import { SpeciesReviewActions } from "@/components/admin/species-review-actions";
import type { Tag } from "@/components/search/search-form";
import { fetchPendingSpecies, type PendingSpecies } from "@/lib/admin/moderation";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { searchSpecies, type SpeciesMatch } from "@/lib/plants/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Sugestões de espécie",
  robots: { index: false },
};

const MAX_SIMILAR = 3;

export default async function SpeciesSuggestionsPage() {
  await requireAdmin("/admin/sugestoes");
  const supabase = await createClient();
  const [pending, tags] = await Promise.all([
    fetchPendingSpecies(supabase),
    supabase.from("tags").select("slug, label"),
  ]);
  const tagLabel = new Map((tags.data ?? []).map((tag) => [tag.slug, tag.label]));

  // Approved species with a similar name: the usual sign of a duplicate.
  const items = await Promise.all(
    pending.map(async (species) => {
      const terms = [species.main_common_name, species.scientific_name].filter(
        (term): term is string => !!term,
      );
      const matches = (await Promise.all(terms.map((term) => searchSpecies(supabase, term)))).flat();
      const unique = new Map<string, SpeciesMatch>();
      for (const match of matches) if (!unique.has(match.id)) unique.set(match.id, match);
      return { species, similar: [...unique.values()].slice(0, MAX_SIMILAR) };
    }),
  );

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-leaf-900 sm:text-3xl">Sugestões de espécie</h1>
        <p className="text-ink-muted">
          Espécies sugeridas por quem usa o site. Ao aprovar, ela passa a aparecer na busca e no cadastro.
        </p>
      </div>
      <AdminNav current="sugestoes" />

      {pending.length === 0 ? (
        <p className="text-ink-muted">Nenhuma sugestão esperando aprovação.</p>
      ) : (
        <ul className="flex flex-col gap-5">
          {items.map(({ species, similar }) => (
            <SuggestionItem
              key={species.id}
              species={species}
              similar={similar}
              tagLabel={tagLabel}
              tags={tags.data ?? []}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function SuggestionItem({
  species,
  similar,
  tagLabel,
  tags,
}: {
  species: PendingSpecies;
  similar: SpeciesMatch[];
  tagLabel: Map<string, string>;
  tags: Tag[];
}) {
  return (
    <li className="box flex flex-col gap-3 p-4">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-lg font-bold text-leaf-900">{species.main_common_name}</h2>
        {species.scientific_name ? <p className="text-ink-muted italic">{species.scientific_name}</p> : null}
        <p className="text-sm text-ink-muted">
          Sugerida {species.suggested_by_name ? `por ${species.suggested_by_name} ` : ""}em{" "}
          {formatDate(species.created_at)}.
        </p>
      </div>

      <dl className="grid gap-2 text-sm">
        {species.other_names.length > 0 ? (
          <Detail term="Outros nomes">{species.other_names.join(", ")}</Detail>
        ) : null}
        {species.tag_slugs.length > 0 ? (
          <Detail term="Usos">
            {species.tag_slugs.map((slug) => tagLabel.get(slug) ?? slug).join(", ")}
          </Detail>
        ) : null}
        {species.description ? <Detail term="Descrição">{species.description}</Detail> : null}
      </dl>

      {similar.length > 0 ? (
        <div role="note" className="rounded-lg border-2 border-ink bg-blush p-3 text-sm text-ink">
          <p className="font-semibold">Já existe espécie parecida. Confira se não é a mesma:</p>
          <ul className="mt-1 list-disc pl-5">
            {similar.map((match) => (
              <li key={match.id}>
                {match.main_common_name}
                {match.scientific_name ? (
                  <span className="text-ink-muted italic"> ({match.scientific_name})</span>
                ) : null}
                {match.matched_name !== match.main_common_name &&
                match.matched_name !== match.scientific_name ? (
                  <span className="text-ink-muted">: também chamada de {match.matched_name}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <SpeciesEdit
        speciesId={species.id}
        tags={tags}
        current={{
          mainCommonName: species.main_common_name,
          scientificName: species.scientific_name,
          otherNames: species.other_names,
          tagSlugs: species.tag_slugs,
          description: species.description,
        }}
      />
      <SpeciesReviewActions speciesId={species.id} name={species.main_common_name} />
    </li>
  );
}

function Detail({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="font-semibold text-ink-muted">{term}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}
