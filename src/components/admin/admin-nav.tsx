import Link from "next/link";

type Section = "inicio" | "revisao" | "sugestoes";

const LINKS: { section: Section; href: string; label: string }[] = [
  { section: "inicio", href: "/admin", label: "Resumo" },
  { section: "revisao", href: "/admin/revisao", label: "Pés em revisão" },
  { section: "sugestoes", href: "/admin/sugestoes", label: "Sugestões de espécie" },
];

export function AdminNav({ current }: { current: Section }) {
  return (
    <nav aria-label="Administração">
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {LINKS.map((link) => {
          const active = link.section === current;
          return (
            <li key={link.section}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "flex min-h-11 items-center rounded-full bg-leaf-700 px-4 text-sm font-semibold whitespace-nowrap text-white"
                    : "flex min-h-11 items-center rounded-full border border-leaf-700 px-4 text-sm font-semibold whitespace-nowrap text-leaf-800 hover:bg-leaf-50"
                }
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
