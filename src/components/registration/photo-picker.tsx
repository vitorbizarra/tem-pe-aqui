"use client";

import { useEffect, useId, useRef, useState } from "react";

import { compressPhoto, PhotoError } from "@/lib/images/compress";
import { MAX_PHOTOS } from "@/lib/validation/plant-form";

export type PickedPhoto = {
  id: string;
  blob: Blob;
  previewUrl: string;
};

type Props = {
  photos: PickedPhoto[];
  onChange: (photos: PickedPhoto[]) => void;
  disabled?: boolean;
};

export function PhotoPicker({ photos, onChange, disabled = false }: Props) {
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Keep the latest list for the unmount cleanup below.
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl)), []);

  const remaining = MAX_PHOTOS - photos.length - processing;

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    const files = Array.from(fileList);
    const accepted = files.slice(0, Math.max(0, remaining));
    if (files.length > accepted.length) {
      setError(`Você pode adicionar no máximo ${MAX_PHOTOS} fotos.`);
    }

    setProcessing((count) => count + accepted.length);
    const added: PickedPhoto[] = [];
    for (const file of accepted) {
      try {
        const blob = await compressPhoto(file);
        added.push({ id: crypto.randomUUID(), blob, previewUrl: URL.createObjectURL(blob) });
      } catch (caught) {
        setError(caught instanceof PhotoError ? caught.message : "Não foi possível preparar essa foto.");
      } finally {
        setProcessing((count) => count - 1);
      }
    }
    if (added.length > 0) onChange([...photosRef.current, ...added]);
    if (inputRef.current) inputRef.current.value = "";
  }

  function remove(photo: PickedPhoto) {
    URL.revokeObjectURL(photo.previewUrl);
    onChange(photos.filter((item) => item.id !== photo.id));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span className="text-base font-semibold text-leaf-900">
          Fotos <span className="font-normal text-ink-muted">(de 1 a {MAX_PHOTOS})</span>
        </span>
        <p id={hintId} className="text-sm text-ink-muted">
          Fotografe a planta de perto, com as folhas aparecendo bem. Evite mostrar fachada, placa ou número de
          casa. A localização e outros dados escondidos da foto são apagados antes do envio.
        </p>
      </div>

      {photos.length > 0 ? (
        <ul aria-label="Fotos adicionadas" className="grid grid-cols-3 gap-2">
          {photos.map((photo, index) => (
            <li
              key={photo.id}
              className="relative aspect-square overflow-hidden rounded-xl border-3 border-ink bg-leaf-50"
            >
              {/* Local blob preview: next/image cannot optimize object URLs. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.previewUrl} alt={`Foto ${index + 1}`} className="size-full object-cover" />
              <button
                type="button"
                onClick={() => remove(photo)}
                disabled={disabled}
                className="absolute top-1 right-1 flex size-11 items-center justify-center rounded-full border-2 border-ink bg-coral text-xl font-bold text-ink"
              >
                <span aria-hidden="true">×</span>
                <span className="sr-only">Remover foto {index + 1}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {remaining > 0 ? (
        <div>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept="image/*"
            multiple
            disabled={disabled}
            aria-describedby={hintId}
            onChange={(event) => handleFiles(event.target.files)}
            className="peer sr-only"
          />
          <label
            htmlFor={inputId}
            className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-3 border-dashed border-ink bg-white px-5 font-bold text-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink hover:bg-mint"
          >
            <CameraIcon />
            {photos.length === 0 ? "Tirar ou escolher foto" : "Adicionar outra foto"}
          </label>
        </div>
      ) : null}

      <p role="status" aria-live="polite" className="text-sm text-ink-muted empty:hidden">
        {processing > 0 ? "Preparando foto…" : ""}
      </p>
      {error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function CameraIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth={2}>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" strokeLinejoin="round" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}
