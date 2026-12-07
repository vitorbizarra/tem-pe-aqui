import Link from "next/link";

import { formatLastConfirmed } from "@/lib/format";
import type { MapPlant } from "@/lib/plants/queries";

export function PlantPopupContent({ plant }: { plant: MapPlant }) {
  return (
    <div className="flex min-w-44 flex-col gap-1 font-sans text-ink">
      <strong className="text-base text-leaf-900">{plant.species_name}</strong>
      {plant.status === "uncertain" ? (
        <span className="text-sm font-semibold text-danger">Incerto: avisaram que não encontraram</span>
      ) : null}
      {plant.precision === "approximate" ? (
        <span className="text-sm text-ink-muted">Localização aproximada (num raio de ~250 m)</span>
      ) : null}
      {plant.is_private_property ? (
        <span className="text-sm text-ink-muted">Local particular: peça licença</span>
      ) : null}
      <span className="text-sm text-ink-muted">{formatLastConfirmed(plant.last_confirmed_at)}</span>
      <Link href={`/pe/${plant.id}`} className="mt-1 text-sm font-semibold text-leaf-700 underline">
        Ver detalhes
      </Link>
    </div>
  );
}
