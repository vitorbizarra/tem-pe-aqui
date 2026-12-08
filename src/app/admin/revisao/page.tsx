import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { AdminNav } from "@/components/admin/admin-nav";
import { PlantReviewActions } from "@/components/admin/plant-review-actions";
import { fetchReviewQueue, type ReviewQueueItem } from "@/lib/admin/moderation";
import { requireAdmin } from "@/lib/auth/session";
import { getPublicEnv } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { plantPhotoUrl } from "@/lib/plants/photos";
import { createClient } from "@/lib/supabase/server";
import { plantHref } from "@/lib/validation/map-filters";

export const metadata: Metadata = {
  title: "Pés em revisão",
  robots: { index: false },
};

export default async function ReviewQueuePage() {
  await requireAdmin("/admin/revisao");
  const queue = await fetchReviewQueue(await createClient());
  const { supabaseUrl } = getPublicEnv();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-leaf-900 sm:text-3xl">Pés em revisão</h1>
        <p className="text-ink-muted">
          Estes pés estão ocultos porque 3 ou mais pessoas avisaram que a espécie está errada. Confira as
          fotos e decida.
        </p>
      </div>
      <AdminNav current="revisao" />

      {queue.length === 0 ? (
        <p className="text-ink-muted">Nenhum pé esperando revisão.</p>
      ) : (
        <ul className="flex flex-col gap-5">
          {queue.map((item) => (
            <QueueItem key={item.id} item={item} supabaseUrl={supabaseUrl} />
          ))}
        </ul>
      )}
    </div>
  );
}

function QueueItem({ item, supabaseUrl }: { item: ReviewQueueItem; supabaseUrl: string }) {
  return (
    <li className="box flex flex-col gap-3 p-4">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-lg font-bold text-leaf-900">Cadastrado como {item.species_name}</h2>
        {item.scientific_name ? (
          <p className="text-sm text-ink-muted italic">{item.scientific_name}</p>
        ) : null}
        <p className="text-sm text-ink-muted">
          {item.wrong_species_count === 1
            ? "1 pessoa avisou"
            : `${item.wrong_species_count} pessoas avisaram`}{" "}
          que a espécie está errada
          {item.last_reported_at ? ` (último aviso em ${formatDate(item.last_reported_at)})` : ""}. Cadastrado
          em {formatDate(item.created_at)}.
        </p>
      </div>

      {item.photo_paths.length > 0 ? (
        <ul aria-label="Fotos" className="scroll-slim flex gap-2 overflow-x-auto pb-2">
          {item.photo_paths.map((path, index) => (
            <li
              key={path}
              className="relative aspect-[4/3] w-40 shrink-0 overflow-hidden rounded-lg border-2 border-ink bg-leaf-50 sm:w-52"
            >
              <a href={plantPhotoUrl(supabaseUrl, path)} target="_blank" rel="noopener noreferrer">
                <Image
                  src={plantPhotoUrl(supabaseUrl, path)}
                  alt={`Foto ${index + 1} (abre em tamanho grande em nova aba)`}
                  fill
                  unoptimized
                  sizes="13rem"
                  className="object-cover"
                />
              </a>
            </li>
          ))}
        </ul>
      ) : null}

      <Link href={plantHref(item.id)} className="self-start text-sm font-semibold text-leaf-700 underline">
        Ver a página do pé
      </Link>

      <PlantReviewActions plantId={item.id} speciesName={item.species_name} />
    </li>
  );
}
