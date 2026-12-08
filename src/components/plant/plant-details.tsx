import Image from "next/image";
import Link from "next/link";

import { PlantReviewActions } from "@/components/admin/plant-review-actions";
import { DirectionsLinks } from "@/components/plant/directions-links";
import { PlantReportActions } from "@/components/plant/plant-report-actions";
import type { CurrentUser } from "@/lib/auth/session";
import { availableReports, type ReportKind } from "@/lib/community/reports";
import { getPublicEnv } from "@/lib/env";
import { formatLastConfirmed } from "@/lib/format";
import { plantPhotoUrl } from "@/lib/plants/photos";
import type { PlantDetail } from "@/lib/plants/queries";
import { mapHref } from "@/lib/validation/map-filters";

type Props = {
  plant: PlantDetail;
  user: CurrentUser | null;
  /** Report kinds this user already sent for the plant recently. */
  sentRecently: Set<ReportKind>;
  /** Right after registering it. */
  justCreated: boolean;
  headingId: string;
};

/** Everything about one plant, shown over the map when it is picked. */
export function PlantDetails({ plant, user, sentRecently, justCreated, headingId }: Props) {
  const isPublic = plant.status === "active" || plant.status === "uncertain";
  const { supabaseUrl } = getPublicEnv();
  const approximate = plant.precision === "approximate";

  return (
    <article aria-labelledby={headingId} className="flex flex-col gap-4">
      <header className="flex flex-col gap-1 pr-12">
        <h2 id={headingId} tabIndex={-1} className="text-2xl font-bold text-ink outline-none">
          Pé de {plant.species_name}
        </h2>
        {plant.scientific_name ? <p className="text-ink-muted italic">{plant.scientific_name}</p> : null}
        <Link
          href={mapHref({ speciesId: plant.species_id, tag: null })}
          scroll={false}
          className="self-start text-sm font-bold text-ink underline"
        >
          Ver todos os pés de {plant.species_name}
        </Link>
      </header>

      {plant.status === "removed" ? null : (
        <DirectionsLinks lat={plant.lat} lng={plant.lng} label={`Pé de ${plant.species_name}`} />
      )}

      {plant.status === "removed" ? (
        <p role="note" className="box p-4 font-medium text-ink">
          {plant.is_owner
            ? "Você removeu este pé. Ele não aparece mais no mapa nem na busca; só você ainda vê esta página."
            : "Este pé foi removido. Ele não aparece mais no mapa nem na busca."}
        </p>
      ) : null}

      {plant.status === "under_review" ? (
        <p role="note" className="box p-4 font-medium text-danger">
          Este pé está oculto e em revisão: algumas pessoas avisaram que a espécie pode estar errada. Um
          administrador vai conferir.
        </p>
      ) : null}

      {plant.status === "under_review" && user?.isAdmin ? (
        <PlantReviewActions plantId={plant.id} speciesName={plant.species_name} refreshAfter />
      ) : null}

      {justCreated && plant.is_owner ? (
        <p role="status" className="box bg-leaf-50 p-4 font-medium text-leaf-900">
          Pé cadastrado. Ele já aparece no mapa.
        </p>
      ) : null}

      {plant.is_owner && plant.status !== "removed" ? (
        <Link href={`/meus-pes/${plant.id}/editar`} className="btn btn-secondary min-h-11 self-start px-4">
          Editar este pé
        </Link>
      ) : null}

      {plant.status === "uncertain" ? (
        <p role="note" className="box p-4 font-medium text-danger">
          Algumas pessoas avisaram que não encontraram este pé. Ele pode ter sido cortado ou removido.
        </p>
      ) : null}

      {plant.photo_paths.length > 0 ? (
        <ul aria-label="Fotos" className="scroll-slim -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
          {plant.photo_paths.map((path, index) => (
            <li
              key={path}
              className="relative aspect-[4/3] w-[80%] shrink-0 snap-center overflow-hidden rounded-xl border-3 border-ink bg-leaf-50"
            >
              <Image
                src={plantPhotoUrl(supabaseUrl, path)}
                alt={`Foto ${index + 1} do pé de ${plant.species_name}`}
                fill
                unoptimized
                sizes="(min-width: 1024px) 18rem, 80vw"
                className="object-cover"
              />
            </li>
          ))}
        </ul>
      ) : null}

      <dl className="box divide-y-2 divide-ink px-4">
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
    <div className="flex flex-col gap-0.5 py-3">
      <dt className="text-sm font-semibold text-ink-muted">{term}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}
