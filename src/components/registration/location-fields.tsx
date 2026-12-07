"use client";

import { useId, useState } from "react";

import { LocationPicker, type PickedLocation, type PickerFocus } from "@/components/map/plant-map-loader";
import { getCurrentPosition, GeolocationFailure } from "@/lib/geo/geolocation";
import type { Precision } from "@/lib/validation/plant-form";

/** Below this zoom the center pin is too coarse to mark a plant. */
export const MIN_PICK_ZOOM = 16;
const GPS_ZOOM = 18;
const POOR_ACCURACY_M = 50;

export type LocationValue = {
  location: PickedLocation | null;
  precision: Precision;
  isPrivateProperty: boolean;
  /** True once the person picked a precision themselves (stops the private-property default). */
  precisionTouched: boolean;
};

type Props = {
  value: LocationValue;
  onChange: (value: LocationValue) => void;
  initial: { lat: number; lng: number; zoom?: number } | null;
};

export function locationProblem(value: LocationValue): string | null {
  if (!value.location || value.location.zoom < MIN_PICK_ZOOM) {
    return "Use sua localização ou aproxime o mapa até ver as ruas e coloque o pino em cima da planta.";
  }
  return null;
}

export function LocationFields({ value, onChange, initial }: Props) {
  const [focus, setFocus] = useState<PickerFocus | null>(null);
  const [locating, setLocating] = useState(false);
  const [gpsMessage, setGpsMessage] = useState<{ kind: "error" | "warning"; text: string } | null>(null);
  const privateId = useId();
  const precisionHintId = useId();

  async function useMyLocation() {
    setLocating(true);
    setGpsMessage(null);
    try {
      const position = await getCurrentPosition();
      setFocus({ lat: position.lat, lng: position.lng, zoom: GPS_ZOOM, key: Date.now() });
      if (position.accuracy > POOR_ACCURACY_M) {
        setGpsMessage({
          kind: "warning",
          text: `O GPS está impreciso agora (cerca de ${Math.round(position.accuracy)} m). Confira no mapa e ajuste o pino se precisar.`,
        });
      }
    } catch (error) {
      setGpsMessage({
        kind: "error",
        text:
          error instanceof GeolocationFailure
            ? `${error.message} Você também pode marcar o ponto movendo o mapa.`
            : "Não foi possível obter sua localização. Marque o ponto movendo o mapa.",
      });
    } finally {
      setLocating(false);
    }
  }

  function setPrivate(isPrivateProperty: boolean) {
    onChange({
      ...value,
      isPrivateProperty,
      // Private places default to approximate, unless the person already chose.
      precision: value.precisionTouched ? value.precision : isPrivateProperty ? "approximate" : "exact",
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          aria-busy={locating}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-leaf-700 px-5 font-semibold text-white hover:bg-leaf-800 disabled:cursor-wait disabled:opacity-80"
        >
          {locating ? "Procurando sua localização…" : "Usar minha localização"}
        </button>
        {gpsMessage ? (
          <p
            role={gpsMessage.kind === "error" ? "alert" : "status"}
            className={
              gpsMessage.kind === "error" ? "text-sm font-medium text-danger" : "text-sm font-medium text-ink"
            }
          >
            {gpsMessage.text}
          </p>
        ) : null}
        <p className="text-sm text-ink-muted">
          Ou mova o mapa (arrastando, tocando ou com as setas do teclado) até o pino vermelho ficar em cima da
          planta.
        </p>
      </div>

      <LocationPicker
        initial={initial}
        focus={focus}
        onChange={(location) => onChange({ ...value, location })}
      />

      <div className="flex items-start gap-3">
        <input
          id={privateId}
          type="checkbox"
          checked={value.isPrivateProperty}
          onChange={(event) => setPrivate(event.target.checked)}
          className="mt-0.5 size-6 shrink-0 accent-leaf-700"
        />
        <label htmlFor={privateId} className="flex flex-col">
          <span className="font-semibold text-ink">Fica em local particular</span>
          <span className="text-sm text-ink-muted">
            Quintal, terreiro, condomínio, sítio… Quem for buscar vai ver o aviso para pedir licença.
          </span>
        </label>
      </div>

      <fieldset className="flex flex-col gap-2" aria-describedby={precisionHintId}>
        <legend className="mb-1 font-semibold text-ink">O que mostrar no mapa para outras pessoas?</legend>
        <PrecisionOption
          checked={value.precision === "exact"}
          onSelect={() => onChange({ ...value, precision: "exact", precisionTouched: true })}
          title="O ponto exato"
          description="Bom para pés em praça, calçada ou terreno público."
        />
        <PrecisionOption
          checked={value.precision === "approximate"}
          onSelect={() => onChange({ ...value, precision: "approximate", precisionTouched: true })}
          title="Só a região (cerca de 250 m)"
          description="O ponto é deslocado ao acaso e aparece como um círculo. Bom para quintais e casas."
        />
        <p id={precisionHintId} className="text-sm text-ink-muted">
          O ponto exato que você marcar fica guardado e só você vê.
        </p>
      </fieldset>
    </div>
  );
}

function PrecisionOption(props: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  description: string;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3 rounded-xl border border-ink/15 bg-white p-3 has-checked:border-leaf-700 has-checked:bg-leaf-50">
      <input
        id={id}
        type="radio"
        name="precision"
        checked={props.checked}
        onChange={props.onSelect}
        className="mt-0.5 size-6 shrink-0 accent-leaf-700"
      />
      <label htmlFor={id} className="flex flex-col">
        <span className="font-semibold text-ink">{props.title}</span>
        <span className="text-sm text-ink-muted">{props.description}</span>
      </label>
    </div>
  );
}
