import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { safeRedirectPath } from "@/lib/auth/safe-redirect";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Entrar",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SignInPage({ searchParams }: Props) {
  const params = await searchParams;
  const next = safeRedirectPath(firstValue(params.next));
  const hasError = firstValue(params.erro) !== undefined;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) {
    redirect(next);
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-leaf-900">Entrar</h1>
        <p className="text-ink-muted">
          Para cadastrar, confirmar ou avisar sobre um pé, entre com sua conta Google. Buscar e ver o mapa não
          exigem conta.
        </p>
      </div>

      {hasError ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-white p-4 text-sm font-medium text-danger"
        >
          O login não foi concluído. Tente de novo.
        </p>
      ) : null}

      <GoogleSignInButton next={next} />

      <p className="text-sm text-ink-muted">
        Seu nome e sua foto do Google não aparecem para outras pessoas no site.
      </p>
    </div>
  );
}
