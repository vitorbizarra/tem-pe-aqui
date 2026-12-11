import Link from "next/link";

import { signOut } from "@/app/auth/actions";
import { AccountMenu } from "@/components/layout/account-menu";
import { LeafMark } from "@/components/layout/leaf-mark";
import { initialOf } from "@/lib/auth/display-name";
import { getCurrentUser } from "@/lib/auth/session";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b-3 border-ink bg-paper">
      <div className="flex h-14 w-full items-center justify-between gap-3 px-4">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2 rounded-lg text-xl font-bold tracking-tight whitespace-nowrap text-ink max-[400px]:text-lg"
        >
          <LeafMark className="size-8 fill-lime" />
          Tem Pé Aqui
        </Link>

        <nav aria-label="Principal" className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/mapa"
            className="flex min-h-11 items-center rounded-lg px-3 text-sm font-bold text-ink underline hover:bg-mint max-sm:hidden"
          >
            Mapa
          </Link>
          <Link href="/cadastrar" className="btn btn-primary min-h-11 gap-1 px-3 text-sm">
            <span aria-hidden="true" className="text-lg leading-none">
              +
            </span>
            Cadastrar
          </Link>
          {user ? (
            <>
              {user.isAdmin ? (
                <Link
                  href="/admin"
                  className="flex min-h-11 items-center rounded-lg px-2 text-sm font-bold text-ink underline hover:bg-mint max-sm:hidden"
                >
                  Admin
                </Link>
              ) : null}
              <Link
                href="/meus-pes"
                className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-bold text-ink hover:bg-mint max-sm:hidden"
              >
                <span
                  aria-hidden="true"
                  className="flex size-9 items-center justify-center rounded-full border-2 border-ink bg-mint font-bold text-ink"
                >
                  {initialOf(user.firstName)}
                </span>
                Meus pés
              </Link>
              <form action={signOut} className="max-sm:hidden">
                <button
                  type="submit"
                  className="min-h-11 rounded-lg px-3 text-sm font-bold text-ink underline hover:bg-mint"
                >
                  Sair
                </button>
              </form>
              <div className="sm:hidden">
                <AccountMenu
                  firstName={user.firstName}
                  initial={initialOf(user.firstName)}
                  isAdmin={user.isAdmin}
                />
              </div>
            </>
          ) : (
            <Link
              href="/entrar"
              className="flex min-h-11 items-center rounded-lg px-3 text-sm font-bold text-ink underline hover:bg-mint"
            >
              Entrar
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
