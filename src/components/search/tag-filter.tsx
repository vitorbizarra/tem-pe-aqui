import Link from "next/link";

import { mapFiltersToQuery, type MapFilters } from "@/lib/validation/map-filters";

export type Tag = {
  slug: string;
  label: string;
};

type Props = {
  tags: Tag[];
  filters: MapFilters;
};

/** Usage filter chips. Plain links, so it works before JavaScript loads. */
export function TagFilter({ tags, filters }: Props) {
  return (
    <nav aria-label="Filtrar por uso">
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <li>
          <Chip href={`/${mapFiltersToQuery({ ...filters, tag: null })}`} active={filters.tag === null}>
            Todos os usos
          </Chip>
        </li>
        {tags.map((tag) => {
          const active = filters.tag === tag.slug;
          return (
            <li key={tag.slug}>
              <Chip
                href={`/${mapFiltersToQuery({ ...filters, tag: active ? null : tag.slug })}`}
                active={active}
              >
                {tag.label}
              </Chip>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      replace
      aria-current={active ? "true" : undefined}
      className={
        active
          ? "flex min-h-11 items-center rounded-full bg-leaf-700 px-4 text-sm font-semibold whitespace-nowrap text-white"
          : "flex min-h-11 items-center rounded-full border border-ink/20 bg-white px-4 text-sm font-semibold whitespace-nowrap text-ink hover:bg-leaf-50"
      }
    >
      {children}
    </Link>
  );
}
