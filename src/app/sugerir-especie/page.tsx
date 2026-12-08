import type { Metadata } from "next";

import { SpeciesSuggestionForm } from "@/components/community/species-suggestion-form";
import { requireUser } from "@/lib/auth/session";
import { fetchMyPendingSuggestions } from "@/lib/community/species-suggestions";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Sugerir uma espécie",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SuggestSpeciesPage({ searchParams }: Props) {
  const nome = (await searchParams).nome;
  const initialName = typeof nome === "string" ? nome.trim().slice(0, 80) : "";
  const user = await requireUser(
    initialName ? `/sugerir-especie?nome=${encodeURIComponent(initialName)}` : "/sugerir-especie",
  );

  const supabase = await createClient();
  const [tags, mine] = await Promise.all([
    supabase.from("tags").select("slug, label").order("label"),
    fetchMyPendingSuggestions(supabase, user.id),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 sm:py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-leaf-900 sm:text-3xl">Sugerir uma espécie</h1>
        <p className="text-ink-muted">
          Não achou a planta na busca? Conte qual é. Um administrador confere e, depois de aprovada, ela
          aparece na busca e no cadastro.
        </p>
      </div>

      <SpeciesSuggestionForm tags={tags.data ?? []} initialName={initialName} />

      {mine.length > 0 ? (
        <section aria-labelledby="my-suggestions" className="flex flex-col gap-2">
          <h2 id="my-suggestions" className="text-lg font-bold text-leaf-900">
            Suas sugestões aguardando aprovação
          </h2>
          <ul className="flex flex-col gap-2">
            {mine.map((species) => (
              <li key={species.id} className="rounded-xl border border-ink/15 bg-white px-4 py-3">
                <span className="font-semibold text-ink">{species.main_common_name}</span>
                {species.scientific_name ? (
                  <span className="text-ink-muted italic"> ({species.scientific_name})</span>
                ) : null}
                <span className="block text-sm text-ink-muted">
                  Enviada em {formatDate(species.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
