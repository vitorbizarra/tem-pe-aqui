import Link from "next/link";

import { signOut } from "@/app/auth/actions";
import { initialOf } from "@/lib/auth/display-name";
import { getCurrentUser } from "@/lib/auth/session";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-leaf-100 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2 rounded-lg text-lg font-bold whitespace-nowrap text-leaf-800 max-[400px]:text-base"
        >
          <LeafMark />
          Tem Pé Aqui
        </Link>

        <nav aria-label="Principal" className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/cadastrar"
            className="flex min-h-11 items-center gap-1 rounded-xl bg-leaf-700 px-3 text-sm font-semibold text-white hover:bg-leaf-800"
          >
            <span aria-hidden="true" className="text-lg leading-none">
              +
            </span>
            Cadastrar
          </Link>
          {user ? (
            <>
              {/* On phones the admin area is linked from Meus pés, so the header fits. */}
              {user.isAdmin ? (
                <Link
                  href="/admin"
                  className="flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-leaf-700 hover:bg-leaf-50 max-sm:hidden"
                >
                  Admin
                </Link>
              ) : null}
              <Link
                href="/meus-pes"
                className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-ink hover:bg-leaf-50"
              >
                <span
                  aria-hidden="true"
                  className="flex size-8 items-center justify-center rounded-full bg-leaf-100 font-bold text-leaf-800"
                >
                  {initialOf(user.firstName)}
                </span>
                <span className="sr-only">Meus pés ({user.firstName})</span>
                <span aria-hidden="true" className="max-sm:hidden">
                  Meus pés
                </span>
              </Link>
              <form action={signOut}>
                <button
                  type="submit"
                  className="min-h-11 rounded-lg px-3 text-sm font-semibold text-leaf-700 hover:bg-leaf-50"
                >
                  Sair
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/entrar"
              className="flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-leaf-700 hover:bg-leaf-50"
            >
              Entrar
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

function LeafMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 fill-leaf-600">
      <path d="M20.5 3.5C12 3.5 5 7.6 5 14.6c0 2 .7 3.6 1.7 4.8L4.3 21.8l1.4 1.4 2.4-2.4c1.2 1 2.8 1.7 4.8 1.7 7 0 11.1-7 11.1-15.5V3.5h-3.5zM12.9 20.5c-1.4 0-2.6-.4-3.4-1.1l7.2-7.2-1.4-1.4-7.2 7.2c-.7-.9-1.1-2-1.1-3.4 0-5.4 5.2-9 12.2-9.1-.1 7-3.7 15-6.3 15z" />
    </svg>
  );
}
