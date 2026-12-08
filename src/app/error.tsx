"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Unexpected errors inside a page. The header and layout stay on screen. */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-10">
      <h1 className="text-2xl font-bold text-leaf-900">Algo deu errado</h1>
      <p role="alert" className="text-ink-muted">
        Não foi possível carregar esta página. Confira sua conexão e tente de novo.
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="min-h-12 rounded-xl bg-leaf-700 px-5 font-semibold text-white hover:bg-leaf-800"
        >
          Tentar de novo
        </button>
        <Link
          href="/"
          className="flex min-h-12 items-center rounded-xl px-5 font-semibold text-leaf-700 underline"
        >
          Voltar para o mapa
        </Link>
      </div>
    </div>
  );
}
