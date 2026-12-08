import type { Metadata } from "next";
import Link from "next/link";

import { AdminNav } from "@/components/admin/admin-nav";
import { fetchPendingSpecies, fetchReviewQueue } from "@/lib/admin/moderation";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Administração",
  robots: { index: false },
};

export default async function AdminPage() {
  await requireAdmin("/admin");
  const supabase = await createClient();
  const [queue, pending] = await Promise.all([fetchReviewQueue(supabase), fetchPendingSpecies(supabase)]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:py-8">
      <h1 className="text-2xl font-bold text-leaf-900 sm:text-3xl">Administração</h1>
      <AdminNav current="inicio" />
      <ul className="grid gap-3 sm:grid-cols-2">
        <SummaryCard
          href="/admin/revisao"
          count={queue.length}
          one="pé oculto esperando revisão"
          many="pés ocultos esperando revisão"
          hint="Pés com 3 ou mais avisos de espécie errada."
        />
        <SummaryCard
          href="/admin/sugestoes"
          count={pending.length}
          one="sugestão de espécie para aprovar"
          many="sugestões de espécie para aprovar"
          hint="Espécies novas só aparecem na busca depois de aprovadas."
        />
      </ul>
    </div>
  );
}

function SummaryCard(props: { href: string; count: number; one: string; many: string; hint: string }) {
  return (
    <li>
      <Link
        href={props.href}
        className="flex h-full flex-col gap-1 rounded-xl border border-ink/15 bg-white p-4 hover:border-leaf-700"
      >
        <span className="text-3xl font-bold text-leaf-900">{props.count}</span>
        <span className="font-semibold text-ink">{props.count === 1 ? props.one : props.many}</span>
        <span className="text-sm text-ink-muted">{props.hint}</span>
      </Link>
    </li>
  );
}
