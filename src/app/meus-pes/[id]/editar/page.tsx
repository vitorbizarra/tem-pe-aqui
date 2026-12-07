import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { PlantEditForm } from "@/components/registration/plant-edit-form";
import { requireUser } from "@/lib/auth/session";
import { fetchMyPlants } from "@/lib/plants/mutations";
import { createClient } from "@/lib/supabase/server";
import { precisionSchema } from "@/lib/validation/plant-form";

export const metadata: Metadata = {
  title: "Editar pé",
};

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditPlantPage({ params }: Props) {
  const { id } = await params;
  await requireUser(`/meus-pes/${id}/editar`);
  if (!z.uuid().safeParse(id).success) notFound();

  // my_plants only returns the caller's own plants, so this doubles as the ownership check.
  const plant = (await fetchMyPlants(await createClient())).find((item) => item.id === id);
  if (!plant) notFound();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-6 sm:py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-leaf-900 sm:text-3xl">Editar pé de {plant.species_name}</h1>
        <p className="text-ink-muted">
          Ajuste o ponto, o que aparece no mapa e as observações. Para trocar a espécie, remova e cadastre de
          novo.
        </p>
      </div>
      <PlantEditForm
        plantId={plant.id}
        speciesName={plant.species_name}
        location={{ lat: plant.lat, lng: plant.lng }}
        precision={precisionSchema.catch("exact").parse(plant.precision)}
        isPrivateProperty={plant.is_private_property}
        notes={plant.notes}
      />
    </div>
  );
}
