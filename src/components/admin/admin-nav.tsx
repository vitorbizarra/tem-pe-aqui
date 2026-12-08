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
      <ul className="scroll-slim -mx-4 flex gap-2 overflow-x-auto px-4 pt-0.5 pb-2">
        {LINKS.map((link) => {
          const active = link.section === current;
          return (
            <li key={link.section}>
              <Link href={link.href} aria-current={active ? "page" : undefined} className="chip">
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
