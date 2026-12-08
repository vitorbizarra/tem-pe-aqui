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
      <ul className="-mx-4 flex overflow-x-auto border-b border-ink/15 px-4">
        {LINKS.map((link) => {
          const active = link.section === current;
          return (
            <li key={link.section}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`-mb-px flex min-h-11 items-center border-b-3 px-3 text-sm font-semibold whitespace-nowrap ${
                  active
                    ? "border-leaf-700 text-leaf-900"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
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
