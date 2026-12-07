"use client";

import { useId } from "react";

import { MAX_NOTES } from "@/lib/validation/plant-form";

type Props = {
  value: string;
  onChange: (value: string) => void;
  approximate: boolean;
  disabled?: boolean;
};

export function NotesField({ value, onChange, approximate, disabled = false }: Props) {
  const id = useId();
  const hintId = useId();
  const counterId = useId();
  const remaining = MAX_NOTES - value.length;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-base font-semibold text-leaf-900">
        Observações <span className="font-normal text-ink-muted">(opcional)</span>
      </label>
      <p id={hintId} className="text-sm text-ink-muted">
        Ex.: “perto do banco da praça”, “pé grande, dá para colher sem subir”. <strong>Todo mundo vê</strong>{" "}
        este texto.
        {approximate
          ? " Como você escolheu mostrar só a região, não escreva número de casa nem endereço."
          : ""}
      </p>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={MAX_NOTES}
        rows={3}
        disabled={disabled}
        aria-describedby={`${hintId} ${counterId}`}
        className="w-full rounded-xl border border-ink/25 bg-white px-4 py-3 text-base text-ink"
      />
      <p id={counterId} className="self-end text-sm text-ink-muted">
        {remaining === 1 ? "Resta 1 caractere" : `Restam ${remaining} caracteres`}
      </p>
    </div>
  );
}
