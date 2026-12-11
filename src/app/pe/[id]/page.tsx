import { redirect } from "next/navigation";
import { z } from "zod";

import { plantHref } from "@/lib/validation/map-filters";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Old and shared plant links: a plant's details now open over the map. */
export default async function PlantPage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) redirect("/mapa");
  const justCreated = (await searchParams).novo === "1";
  redirect(`${plantHref(id)}${justCreated ? "&novo=1" : ""}`);
}
