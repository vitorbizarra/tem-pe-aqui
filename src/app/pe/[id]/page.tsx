import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";

import { PlantReviewActions } from "@/components/admin/plant-review-actions";
import { PlantReportActions } from "@/components/plant/plant-report-actions";
import { getCurrentUser } from "@/lib/auth/session";
import { availableReports, fetchRecentReportKinds } from "@/lib/community/reports";
import { getPublicEnv } from "@/lib/env";
import { formatLastConfirmed } from "@/lib/format";
import { plantPhotoUrl } from "@/lib/plants/photos";
import { fetchPlant } from "@/lib/plants/queries";
import { createClient } from "@/lib/supabase/server";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const loadPlant = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  return fetchPlant(supabase, id);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const plant = await loadPlant((await params).id);
  return plant ? { title: `Pé de ${plant.species_name}` } : { title: "Pé não encontrado" };
}

export default async function PlantPage({ params, searchParams }: Props) {
  const plant = await loadPlant((await params).id);
  const justCreated = (await searchParams).novo === "1";
  if (!plant) notFound();

  const user = await getCurrentUser();
  const isPublic = plant.status === "active" || plant.status === "uncertain";
  const sentRecently =
    user && isPublic ? await fetchRecentReportKinds(await createClient(), plant.id) : new Set<never>();

  const { supabaseUrl } = getPublicEnv();
  const approximate = plant.precision === "approximate";
  const osmUrl = `https://www.openstreetmap.org/?mlat=${plant.lat}&mlon=${plant.lng}#map=${approximate ? 16 : 18}/${plant.lat}/${plant.lng}`;

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:py-8">
      <Link href={`/?especie=${plant.species_id}`} className="text-sm font-semibold text-leaf-700 underline">
        ← Ver todos os pés de {plant.species_name}
      </Link>

      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-leaf-900 sm:text-3xl">Pé de {plant.species_name}</h1>
        {plant.scientific_name ? <p className="text-ink-muted italic">{plant.scientific_name}</p> : null}
      </header>

      {plant.status === "removed" ? (
        <p role="note" className="rounded-xl border border-ink/20 bg-white p-4 font-medium text-ink">
          {plant.is_owner
            ? "Você removeu este pé. Ele não aparece mais no mapa nem na busca; só você ainda vê esta página."
            : "Este pé foi removido. Ele não aparece mais no mapa nem na busca."}
        </p>
      ) : null}

      {plant.status === "under_review" ? (
        <p role="note" className="rounded-xl border border-danger/30 bg-white p-4 font-medium text-danger">
          Este pé está oculto e em revisão: algumas pessoas avisaram que a espécie pode estar errada. Um
          administrador vai conferir.
        </p>
      ) : null}

      {plant.status === "under_review" && user?.isAdmin ? (
        <PlantReviewActions plantId={plant.id} speciesName={plant.species_name} refreshAfter />
      ) : null}

      {justCreated && plant.is_owner ? (
        <p
          role="status"
          className="rounded-xl border border-leaf-600 bg-leaf-50 p-4 font-medium text-leaf-900"
        >
          Pronto! O pé foi cadastrado e já aparece no mapa. Obrigado por ajudar.
        </p>
      ) : null}

      {plant.is_owner && plant.status !== "removed" ? (
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/meus-pes/${plant.id}/editar`}
            className="flex min-h-11 items-center rounded-xl border border-leaf-700 px-4 font-semibold text-leaf-800 hover:bg-leaf-50"
          >
            Editar este pé
          </Link>
          <Link
            href="/meus-pes"
            className="flex min-h-11 items-center rounded-xl px-4 font-semibold text-leaf-800 underline"
          >
            Meus pés
          </Link>
        </div>
      ) : null}

      {plant.status === "uncertain" ? (
        <p role="note" className="rounded-xl border border-danger/30 bg-white p-4 font-medium text-danger">
          Algumas pessoas avisaram que não encontraram este pé. Ele pode ter sido cortado ou removido.
        </p>
      ) : null}

      {plant.photo_paths.length > 0 ? (
        <ul aria-label="Fotos" className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4">
          {plant.photo_paths.map((path, index) => (
            <li
              key={path}
              className="relative aspect-[4/3] w-[85%] shrink-0 snap-center overflow-hidden rounded-xl bg-leaf-50 sm:w-[70%]"
            >
              <Image
                src={plantPhotoUrl(supabaseUrl, path)}
                alt={`Foto ${index + 1} do pé de ${plant.species_name}`}
                fill
                unoptimized
                sizes="(min-width: 640px) 70vw, 85vw"
                className="object-cover"
                priority={index === 0}
              />
            </li>
          ))}
        </ul>
      ) : null}

      <dl className="grid gap-3 rounded-xl border border-ink/15 bg-white p-4 sm:grid-cols-2">
        <Detail term="Última confirmação">
          {formatLastConfirmed(plant.last_confirmed_at)}
          {plant.not_found_count > 0 ? (
            <span className="block text-sm text-ink-muted">
              {plant.not_found_count === 1
                ? "1 pessoa não encontrou desde então."
                : `${plant.not_found_count} pessoas não encontraram desde então.`}
            </span>
          ) : null}
        </Detail>
        <Detail term="Localização">
          {approximate
            ? "Aproximada: em algum lugar num raio de ~250 m do ponto"
            : "Exata: no ponto marcado no mapa"}
        </Detail>
        {plant.is_private_property ? (
          <Detail term="Local particular">
            Fica em propriedade particular: peça licença antes de colher.
          </Detail>
        ) : null}
        {plant.notes ? <Detail term="Observações">{plant.notes}</Detail> : null}
      </dl>

      {approximate ? (
        <p className="text-sm text-ink-muted">
          Quem cadastrou preferiu não mostrar o ponto exato. Procure pela planta nos arredores.
        </p>
      ) : null}

      <a
        href={osmUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-12 items-center justify-center rounded-xl border border-leaf-700 px-5 font-semibold text-leaf-800 hover:bg-leaf-50"
      >
        Abrir no OpenStreetMap
        <span className="sr-only"> (abre em nova aba)</span>
      </a>

      {isPublic ? (
        <PlantReportActions
          plantId={plant.id}
          speciesName={plant.species_name}
          signedIn={user !== null}
          available={availableReports({ isOwner: plant.is_owner, sentRecently })}
          sentRecently={[...sentRecently]}
        />
      ) : null}
    </article>
  );
}

function Detail({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-sm font-semibold text-ink-muted">{term}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}
