"use client";

import { useSyncExternalStore } from "react";

import { detectPlatform, directionsHref, type Platform } from "@/lib/geo/map-links";

type Props = {
  lat: number;
  lng: number;
  /** Name shown by map apps that accept one (geo: links). */
  label: string;
};

const noop = () => () => {};

/** Read after hydration; the server renders the Google Maps link. */
function usePlatform(): Platform {
  return useSyncExternalStore(
    noop,
    () => detectPlatform(navigator.userAgent),
    () => "other",
  );
}

/** A single "Como chegar" button that opens the person's own map app. */
export function DirectionsLinks({ lat, lng, label }: Props) {
  const platform = usePlatform();
  const opensInBrowser = platform !== "android";

  return (
    <a
      href={directionsHref({ lat, lng }, label, platform)}
      {...(opensInBrowser ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="btn btn-primary w-full text-base"
    >
      <RouteIcon />
      Como chegar
      {opensInBrowser ? <span className="sr-only"> (abre em nova aba)</span> : null}
    </a>
  );
}

function RouteIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth={2.5}>
      <path d="M3 11 21 3l-8 18-2-8-8-2z" strokeLinejoin="round" />
    </svg>
  );
}
