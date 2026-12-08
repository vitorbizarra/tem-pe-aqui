"use client";

import { useSyncExternalStore } from "react";

import { mapLinks } from "@/lib/geo/map-links";

type Props = {
  lat: number;
  lng: number;
  /** Name shown by map apps that accept one (geo: links). */
  label: string;
};

const noop = () => () => {};

/** `geo:` links only work on Android; elsewhere they would do nothing. */
function useIsAndroid(): boolean {
  return useSyncExternalStore(
    noop,
    () => /android/i.test(navigator.userAgent),
    () => false,
  );
}

export function DirectionsLinks({ lat, lng, label }: Props) {
  const isAndroid = useIsAndroid();
  const links = mapLinks({ lat, lng }, label).filter((link) => link.app !== "geo" || isAndroid);

  return (
    <section aria-labelledby="directions-heading" className="flex flex-col gap-2">
      <h2 id="directions-heading" className="text-lg font-bold text-leaf-900">
        Como chegar
      </h2>
      <ul className="flex flex-wrap gap-2">
        {links.map((link) => (
          <li key={link.app}>
            <a
              href={link.href}
              {...(link.app === "geo" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
              className="flex min-h-11 items-center rounded-xl border border-leaf-700 px-4 font-semibold text-leaf-800 hover:bg-leaf-50"
            >
              {link.label}
              {link.app === "geo" ? null : <span className="sr-only"> (abre em nova aba)</span>}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
