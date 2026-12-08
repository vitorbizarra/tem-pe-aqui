export type MapLink = { app: "google" | "waze" | "apple" | "geo"; label: string; href: string };

/** Up to 6 decimals (~10 cm): enough for any map app and keeps the URLs short. */
function coord(value: number): string {
  return String(Math.round(value * 1e6) / 1e6);
}

/**
 * Links that open directions to a point in the usual map apps. On phones the
 * https links open the installed app when there is one. `geo:` hands the point
 * to any map app (Android); it does nothing on desktops or iOS, so the caller
 * decides whether to show it.
 */
export function mapLinks(point: { lat: number; lng: number }, label: string): MapLink[] {
  const lat = coord(point.lat);
  const lng = coord(point.lng);
  return [
    {
      app: "google",
      label: "Google Maps",
      href: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
    },
    { app: "waze", label: "Waze", href: `https://waze.com/ul?ll=${lat},${lng}&navigate=yes` },
    { app: "apple", label: "Apple Maps", href: `https://maps.apple.com/?daddr=${lat},${lng}` },
    {
      app: "geo",
      label: "Outro app de mapas",
      href: `geo:${lat},${lng}?q=${lat},${lng}(${encodeURIComponent(label)})`,
    },
  ];
}
