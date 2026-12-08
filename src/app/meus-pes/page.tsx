import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { signOut } from "@/app/auth/actions";
import { RemovePlantButton } from "@/components/plant/remove-plant-button";
import { requireUser } from "@/lib/auth/session";
import { getPublicEnv } from "@/lib/env";
import { formatLastConfirmed } from "@/lib/format";
import { fetchMyPlants, type MyPlant } from "@/lib/plants/mutations";
import { plantPhotoUrl } from "@/lib/plants/photos";
import { createClient } from "@/lib/supabase/server";
import { plantHref } from "@/lib/validation/map-filters";

export const metadata: Metadata = {
  title: "Meus pés",
};

const STATUS_LABEL: Record<string, { text: string; className: string } | undefined> = {
  uncertain: {
    text: "Incerto: algumas pessoas não encontraram",
    className: "text-danger",
  },
  under_review: {
    text: "Oculto, em revisão: avisaram que a espécie pode estar errada",
    className: "text-danger",
  },
};

export default async function MyPlantsPage() {
  const user = await requireUser("/meus-pes");
  const plants = await fetchMyPlants(await createClient());
  const { supabaseUrl } = getPublicEnv();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-leaf-900 sm:text-3xl">Meus pés</h1>
          <p className="text-ink-muted">
            {plants.length === 0
              ? "Você ainda não cadastrou nenhum pé."
              : plants.length === 1
                ? "1 pé cadastrado por você."
                : `${plants.length} pés cadastrados por você.`}
          </p>
        </div>
        <Link href="/cadastrar" className="btn btn-primary min-h-12 px-5">
          Cadastrar um pé
        </Link>
      </div>

      {/* On phones the header has no room for these. */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 sm:hidden">
        {user.isAdmin ? (
          <Link href="/admin" className="flex min-h-11 items-center font-bold text-ink underline">
            Ir para a administração
          </Link>
        ) : null}
        <form action={signOut}>
          <button type="submit" className="min-h-11 font-bold text-ink underline">
            Sair da conta
          </button>
        </form>
      </div>

      {plants.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {plants.map((plant) => (
            <PlantItem key={plant.id} plant={plant} supabaseUrl={supabaseUrl} />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function PlantItem({ plant, supabaseUrl }: { plant: MyPlant; supabaseUrl: string }) {
  const status = STATUS_LABEL[plant.status];
  const firstPhoto = plant.photo_paths?.[0];
  const isPublic = plant.status !== "under_review";

  return (
    <li className="box flex flex-col gap-3 p-4 sm:flex-row">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-lg border-2 border-ink bg-leaf-50 sm:w-32">
        {firstPhoto ? (
          <Image
            src={plantPhotoUrl(supabaseUrl, firstPhoto)}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 640px) 8rem, 100vw"
            className="object-cover"
          />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 className="text-lg font-bold text-leaf-900">{plant.species_name}</h2>
        {status ? <p className={`text-sm font-semibold ${status.className}`}>{status.text}</p> : null}
        <p className="text-sm text-ink-muted">
          {plant.precision === "approximate" ? "Mostra só a região" : "Mostra o ponto exato"}
          {plant.is_private_property ? " · Local particular" : ""} ·{" "}
          {formatLastConfirmed(plant.last_confirmed_at)}
        </p>
        {plant.notes ? <p className="text-sm text-ink">{plant.notes}</p> : null}
        <div className="mt-2 flex flex-wrap items-start gap-2">
          {isPublic ? (
            <Link
              href={plantHref(plant.id)}
              className="flex min-h-11 items-center rounded-xl px-4 font-semibold text-leaf-800 underline"
            >
              Ver<span className="sr-only"> pé de {plant.species_name}</span>
            </Link>
          ) : null}
          <Link href={`/meus-pes/${plant.id}/editar`} className="btn btn-secondary min-h-11 px-4">
            Editar<span className="sr-only"> pé de {plant.species_name}</span>
          </Link>
          <RemovePlantButton plantId={plant.id} speciesName={plant.species_name} />
        </div>
      </div>
    </li>
  );
}
