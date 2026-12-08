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
      <ul className="divide-y divide-ink/10 border-b border-ink/10">
        <SummaryRow
          href="/admin/revisao"
          label="Pés em revisão"
          count={queue.length}
          hint="Ocultos depois de 3 avisos de espécie errada."
        />
        <SummaryRow
          href="/admin/sugestoes"
          label="Sugestões de espécie"
          count={pending.length}
          hint="Só aparecem na busca depois de aprovadas."
        />
      </ul>
    </div>
  );
}

function SummaryRow(props: { href: string; label: string; count: number; hint: string }) {
  return (
    <li>
      <Link href={props.href} className="flex items-center justify-between gap-4 py-3 hover:bg-leaf-50">
        <span className="flex flex-col">
          <span className="font-semibold text-leaf-900 underline">{props.label}</span>
          <span className="text-sm text-ink-muted">{props.hint}</span>
        </span>
        <span className="text-lg font-bold text-ink tabular-nums">
          {props.count}
          <span className="sr-only">{props.count === 1 ? " item esperando" : " itens esperando"}</span>
        </span>
      </Link>
    </li>
  );
}
