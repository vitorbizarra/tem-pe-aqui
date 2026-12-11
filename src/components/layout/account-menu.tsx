"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { signOut } from "@/app/auth/actions";

type Props = {
  firstName: string;
  initial: string;
  isAdmin: boolean;
};

const ITEM = "flex min-h-12 w-full items-center px-4 text-left font-bold text-ink hover:bg-mint";

/**
 * Phones: the avatar opens a small menu with Mapa, Meus pés, the admin area and
 * Sair, so the header fits at 360px. Native popover: closes on Esc and on a
 * tap outside.
 */
export function AccountMenu({ firstName, initial, isAdmin }: Props) {
  const menu = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // The header stays mounted across navigations: close the menu when the page changes.
  useEffect(() => {
    if (menu.current?.matches(":popover-open")) menu.current.hidePopover();
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        popoverTarget="account-menu"
        className="flex size-11 items-center justify-center rounded-full"
      >
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-full border-2 border-ink bg-mint font-bold text-ink"
        >
          {initial}
        </span>
        <span className="sr-only">Menu da conta ({firstName})</span>
      </button>

      <div
        ref={menu}
        id="account-menu"
        popover="auto"
        className="fixed inset-auto top-16 right-3 m-0 w-56 overflow-hidden rounded-xl border-3 border-ink bg-white p-0 py-1 shadow-brutal"
      >
        <nav aria-label="Conta">
          <ul>
            <li>
              <Link href="/mapa" className={ITEM}>
                Mapa
              </Link>
            </li>
            <li>
              <Link href="/meus-pes" className={ITEM}>
                Meus pés
              </Link>
            </li>
            {isAdmin ? (
              <li>
                <Link href="/admin" className={ITEM}>
                  Administração
                </Link>
              </li>
            ) : null}
            <li className="border-t-2 border-ink">
              <form action={signOut}>
                <button type="submit" className={ITEM}>
                  Sair
                </button>
              </form>
            </li>
          </ul>
        </nav>
      </div>
    </>
  );
}
