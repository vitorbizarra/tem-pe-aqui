"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { SpeciesCombobox } from "@/components/search/species-combobox";
import { plantErrorMessage, uploadErrorMessage } from "@/lib/plants/errors";
import { createPlant, discardPlantPhotos, uploadPlantPhoto } from "@/lib/plants/mutations";
import type { SpeciesMatch } from "@/lib/plants/queries";
import { createClient } from "@/lib/supabase/client";
import { firstIssue, newPlantSchema } from "@/lib/validation/plant-form";

import { LocationFields, locationProblem, type LocationValue } from "./location-fields";
import { NotesField } from "./notes-field";
import { PhotoPicker, type PickedPhoto } from "./photo-picker";

const STEPS = ["Qual planta?", "Onde fica?", "Fotos e observações"] as const;
type Step = 0 | 1 | 2;

type Species = Pick<SpeciesMatch, "id" | "main_common_name" | "scientific_name">;

export function PlantRegistrationForm() {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const [step, setStep] = useState<Step>(0);
  const [species, setSpecies] = useState<Species | null>(null);
  const [location, setLocation] = useState<LocationValue>({
    location: null,
    precision: "exact",
    isPrivateProperty: false,
    precisionTouched: false,
  });
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);

  const submitting = progress !== null;

  // Move focus to the step title so screen readers announce the new step.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  // Clear a validation message once the person fixes what it pointed at.
  function changeLocation(value: LocationValue) {
    setLocation(value);
    if (locationProblem(value) === null) setError(null);
  }

  function changePhotos(value: PickedPhoto[]) {
    setPhotos(value);
    if (value.length > 0) setError(null);
  }

  function goTo(next: Step) {
    setError(null);
    setStep(next);
  }

  function next() {
    if (step === 0 && !species) return setError("Escolha a planta para continuar.");
    if (step === 1) {
      const problem = locationProblem(location);
      if (problem) return setError(problem);
    }
    goTo((step + 1) as Step);
  }

  async function submit() {
    setError(null);
    const parsed = newPlantSchema.safeParse({
      speciesId: species?.id ?? "",
      location: location.location ? { lat: location.location.lat, lng: location.location.lng } : null,
      precision: location.precision,
      isPrivateProperty: location.isPrivateProperty,
      notes,
      photoCount: photos.length,
    });
    if (!parsed.success) return setError(firstIssue(parsed.error));

    const client = createClient();
    const uploaded: string[] = [];
    try {
      for (const [index, photo] of photos.entries()) {
        setProgress(
          photos.length === 1 ? "Enviando a foto…" : `Enviando foto ${index + 1} de ${photos.length}…`,
        );
        try {
          uploaded.push(await uploadPlantPhoto(client, photo.blob));
        } catch (uploadError) {
          throw new Error(uploadErrorMessage(uploadError));
        }
      }
      setProgress("Salvando o cadastro…");
      const plantId = await createPlant(client, parsed.data, uploaded);
      router.push(`/pe/${plantId}?novo=1`);
    } catch (caught) {
      await discardPlantPhotos(client, uploaded).catch(() => {});
      setError(caught instanceof Error && !("code" in caught) ? caught.message : plantErrorMessage(caught));
      setProgress(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <ol aria-label="Etapas do cadastro" className="grid grid-cols-3 gap-2">
        {STEPS.map((label, index) => (
          <li
            key={label}
            aria-current={index === step ? "step" : undefined}
            className={`flex flex-col gap-1 border-t-4 pt-2 text-sm ${
              index <= step ? "border-leaf-700 text-leaf-900" : "border-ink/15 text-ink-muted"
            } ${index === step ? "font-bold" : ""}`}
          >
            <span>Passo {index + 1}</span>
            <span className="hidden sm:inline">{label}</span>
          </li>
        ))}
      </ol>

      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-bold text-leaf-900">
        {step + 1}. {STEPS[step]}
      </h2>

      {step === 0 ? (
        <div className="flex flex-col gap-4">
          <SpeciesCombobox
            label="Busque pelo nome que você conhece"
            onSelect={(match) => {
              setSpecies(match);
              setError(null);
            }}
            offerSuggestion
            footer={
              <p className="text-sm text-ink-muted">
                Não achou a planta?{" "}
                <Link href="/sugerir-especie" className="font-semibold text-leaf-700 underline">
                  Sugira uma espécie nova
                </Link>
                . Depois que um administrador aprovar, você pode cadastrar o pé.
              </p>
            }
          />
          {species ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-leaf-700 bg-leaf-50 p-4">
              <div className="flex flex-col">
                <span className="text-sm text-ink-muted">Planta escolhida</span>
                <span className="text-lg font-bold text-leaf-900">{species.main_common_name}</span>
                {species.scientific_name ? (
                  <i className="text-sm text-ink-muted">{species.scientific_name}</i>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setSpecies(null)}
                className="min-h-11 rounded-lg px-3 text-sm font-semibold text-leaf-800 underline"
              >
                Trocar
              </button>
            </div>
          ) : (
            <p className="text-sm text-ink-muted">
              Não achou a planta? A sugestão de espécies novas chega em breve.
            </p>
          )}
        </div>
      ) : null}

      {step === 1 ? (
        <LocationFields value={location} onChange={changeLocation} initial={location.location} />
      ) : null}

      {step === 2 ? (
        <div className="flex flex-col gap-6">
          <PhotoPicker photos={photos} onChange={changePhotos} disabled={submitting} />
          <NotesField
            value={notes}
            onChange={setNotes}
            approximate={location.precision === "approximate"}
            disabled={submitting}
          />
          <Summary species={species} location={location} />
        </div>
      ) : null}

      <div aria-live="polite" className="flex flex-col gap-2 empty:hidden">
        {progress ? <p className="font-medium text-ink">{progress}</p> : null}
        {error ? (
          <p role="alert" className="font-medium text-danger">
            {error}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => goTo((step - 1) as Step)}
            disabled={submitting}
            className="min-h-12 rounded-xl border border-ink/25 px-5 font-semibold text-ink hover:bg-white disabled:opacity-60"
          >
            Voltar
          </button>
        ) : (
          <span />
        )}
        {step < 2 ? (
          <button
            type="button"
            onClick={next}
            className="min-h-12 rounded-xl bg-leaf-700 px-6 font-semibold text-white hover:bg-leaf-800"
          >
            Continuar
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={submitting}
            aria-busy={submitting}
            className="min-h-12 rounded-xl bg-leaf-700 px-6 font-semibold text-white hover:bg-leaf-800 disabled:cursor-wait disabled:opacity-80"
          >
            {submitting ? "Enviando…" : "Cadastrar pé"}
          </button>
        )}
      </div>
    </div>
  );
}

function Summary({ species, location }: { species: Species | null; location: LocationValue }) {
  return (
    <section aria-label="Resumo do cadastro" className="rounded-xl border border-ink/15 bg-white p-4 text-sm">
      <dl className="grid gap-2 sm:grid-cols-3">
        <div>
          <dt className="text-ink-muted">Planta</dt>
          <dd className="font-semibold text-ink">{species?.main_common_name ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">No mapa</dt>
          <dd className="font-semibold text-ink">
            {location.precision === "exact" ? "Ponto exato" : "Só a região (~250 m)"}
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">Local</dt>
          <dd className="font-semibold text-ink">{location.isPrivateProperty ? "Particular" : "Público"}</dd>
        </div>
      </dl>
    </section>
  );
}
