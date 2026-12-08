import Link from "next/link";

import { formatDistance, formatLastConfirmed } from "@/lib/format";
import type { NearbyPlant } from "@/lib/plants/queries";

type Props = {
  plants: NearbyPlant[];
  radiusKm: number;
  speciesName: string | null;
  /** Link that opens a plant's details over the map. */
  hrefFor: (plantId: string) => string;
  /** Told when a plant is picked, before its details load. */
  onPick?: (plantId: string) => void;
};

export function NearbyList({ plants, radiusKm, speciesName, hrefFor, onPick }: Props) {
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
    <ol aria-label="Pés mais próximos, do mais perto ao mais longe" className="flex flex-col gap-3 pt-1 pr-1">
      {plants.map((plant) => (
        <li key={plant.id}>
          <Link
            href={hrefFor(plant.id)}
            scroll={false}
            onClick={() => onPick?.(plant.id)}
            className="box flex flex-col gap-1 px-4 py-3 transition-[translate,box-shadow] duration-75 hover:-translate-y-px hover:bg-mint active:translate-x-1 active:translate-y-1 active:shadow-none"
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className="text-lg font-bold text-ink">{plant.species_name}</span>
              <span className="shrink-0 text-sm font-bold text-ink">
                {plant.precision === "approximate" ? "cerca de " : ""}
                {formatDistance(plant.distance_m)}
              </span>
            </span>
            <span className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-ink-muted">
              {plant.status === "uncertain" ? <span className="badge bg-coral">Incerto</span> : null}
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
