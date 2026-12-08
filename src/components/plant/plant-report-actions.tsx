"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { sendReport, type ReportKind } from "@/lib/community/reports";
import { plantErrorMessage } from "@/lib/plants/errors";
import { createClient } from "@/lib/supabase/client";

type Props = {
  plantId: string;
  speciesName: string;
  signedIn: boolean;
  /** Reports the person can send now (see availableReports). */
  available: ReportKind[];
  /** Reports the person already sent in the last 24 h. */
  sentRecently: ReportKind[];
};

const THANKS: Record<ReportKind, string> = {
  confirmed: "Obrigado! Você confirmou que o pé ainda está lá.",
  not_found: "Obrigado pelo aviso. Se mais pessoas não encontrarem, o pé aparece como incerto no mapa.",
  wrong_species:
    "Obrigado pelo aviso. Se mais pessoas avisarem, o pé fica oculto até um administrador conferir.",
};

const SENT: Record<ReportKind, string> = {
  confirmed: "Você confirmou este pé nas últimas 24 horas.",
  not_found: "Você avisou que não encontrou este pé nas últimas 24 horas.",
  wrong_species: "Você avisou que a espécie está errada nas últimas 24 horas.",
};

/** "Still here" / "not found" / "wrong species". The negative reports ask for confirmation first. */
export function PlantReportActions({ plantId, speciesName, signedIn, available, sentRecently }: Props) {
  const router = useRouter();
  const [confirming, setConfirming] = useState<ReportKind | null>(null);
  const [sending, setSending] = useState<ReportKind | null>(null);
  const [thanks, setThanks] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!signedIn) {
    return (
      <Section>
        <p className="text-ink-muted">
          Passou por este pé? Entre para confirmar que ele ainda está lá ou avisar se não encontrou.
        </p>
        <Link
          href={`/entrar?next=${encodeURIComponent(`/pe/${plantId}`)}`}
          className="flex min-h-12 items-center justify-center rounded-xl border border-leaf-700 px-5 font-semibold text-leaf-800 hover:bg-leaf-50"
        >
          Entrar para confirmar ou avisar
        </Link>
      </Section>
    );
  }

  async function send(kind: ReportKind) {
    setSending(kind);
    setError(null);
    setThanks(null);
    try {
      await sendReport(createClient(), plantId, kind);
      setConfirming(null);
      setThanks(THANKS[kind]);
      router.refresh();
    } catch (caught) {
      setError(plantErrorMessage(caught));
    } finally {
      setSending(null);
    }
  }

  const busy = sending !== null;

  return (
    <Section>
      {available.includes("confirmed") ? (
        <button
          type="button"
          onClick={() => send("confirmed")}
          disabled={busy}
          aria-busy={sending === "confirmed"}
          className="min-h-12 rounded-xl bg-leaf-700 px-5 font-semibold text-white hover:bg-leaf-800 disabled:opacity-70"
        >
          {sending === "confirmed" ? "Enviando…" : "Ainda está aqui"}
        </button>
      ) : null}

      {confirming === null ? (
        <div className="flex flex-wrap gap-2">
          {available.includes("not_found") ? (
            <button
              type="button"
              onClick={() => setConfirming("not_found")}
              disabled={busy}
              className="min-h-11 rounded-xl border border-ink/25 px-4 font-semibold text-ink hover:bg-white"
            >
              Não encontrei
            </button>
          ) : null}
          {available.includes("wrong_species") ? (
            <button
              type="button"
              onClick={() => setConfirming("wrong_species")}
              disabled={busy}
              className="min-h-11 rounded-xl border border-ink/25 px-4 font-semibold text-ink hover:bg-white"
            >
              A espécie está errada
            </button>
          ) : null}
        </div>
      ) : (
        <div
          role="group"
          aria-label={confirming === "not_found" ? "Confirmar: não encontrei" : "Confirmar: espécie errada"}
          className="flex flex-col gap-2 rounded-xl border border-ink/15 bg-white p-4"
        >
          <p className="font-medium text-ink">
            {confirming === "not_found"
              ? "Você foi até o local e não achou o pé? Se a localização for aproximada, procure nos arredores antes de avisar."
              : `Você viu a planta e ela não é ${speciesName}? Com 3 avisos, o pé fica oculto até um administrador conferir.`}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => send(confirming)}
              disabled={busy}
              aria-busy={busy}
              className="min-h-11 rounded-xl bg-danger px-4 font-semibold text-white disabled:opacity-70"
            >
              {busy ? "Enviando…" : "Sim, enviar aviso"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(null)}
              disabled={busy}
              className="min-h-11 rounded-xl border border-ink/25 px-4 font-semibold text-ink"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {thanks ? (
        <p role="status" className="font-medium text-leaf-800">
          {thanks}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="font-medium text-danger">
          {error}
        </p>
      ) : null}
      {!thanks && sentRecently.length > 0 ? (
        <ul className="flex flex-col gap-1 text-sm text-ink-muted">
          {sentRecently.map((kind) => (
            <li key={kind}>{SENT[kind]}</li>
          ))}
        </ul>
      ) : null}
    </Section>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  return (
    <section aria-labelledby="report-heading" className="flex flex-col gap-3">
      <h2 id="report-heading" className="text-lg font-bold text-leaf-900">
        Você passou por aqui?
      </h2>
      {children}
    </section>
  );
}
