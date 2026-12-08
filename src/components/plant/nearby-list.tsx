import Link from "next/link";

import { formatDistance, formatLastConfirmed } from "@/lib/format";
import type { NearbyPlant } from "@/lib/plants/queries";

type Props = {
  plants: NearbyPlant[];
  radiusKm: number;
  speciesName: string | null;
};

export function NearbyList({ plants, radiusKm, speciesName }: Props) {
  if (plants.length === 0) {
    return (
      <p className="text-ink-muted">
        {speciesName
          ? `Nenhum pé de ${speciesName} cadastrado num raio de ${radiusKm} km.`
          : `Nenhum pé cadastrado num raio de ${radiusKm} km.`}{" "}
        Conhece algum?{" "}
        <Link href="/cadastrar" className="font-semibold text-leaf-700 underline">
          Cadastre
        </Link>
        .
      </p>
    );
  }

  return (
    <ol
      aria-label="Pés mais próximos, do mais perto ao mais longe"
      className="-mx-4 divide-y divide-ink/10 border-y border-ink/10"
    >
      {plants.map((plant) => (
        <li key={plant.id}>
          <Link href={`/pe/${plant.id}`} className="flex flex-col gap-0.5 px-4 py-3 hover:bg-leaf-50">
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-semibold text-leaf-900">{plant.species_name}</span>
              <span className="shrink-0 text-sm font-semibold text-ink">
                {plant.precision === "approximate" ? "cerca de " : ""}
                {formatDistance(plant.distance_m)}
              </span>
            </span>
            <span className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-ink-muted">
              {plant.status === "uncertain" ? (
                <span className="font-semibold text-danger">Incerto</span>
              ) : null}
              {plant.precision === "approximate" ? <span>Localização aproximada</span> : null}
              {plant.is_private_property ? <span>Local particular: peça licença</span> : null}
              <span>{formatLastConfirmed(plant.last_confirmed_at)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
