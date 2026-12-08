export type Platform = "android" | "ios" | "other";

/** Up to 6 decimals (~10 cm): enough for any map app and keeps the URLs short. */
function coord(value: number): string {
  return String(Math.round(value * 1e6) / 1e6);
}

export function detectPlatform(userAgent: string): Platform {
  if (/android/i.test(userAgent)) return "android";
  // iPadOS reports itself as a Mac; it is told apart by touch elsewhere if ever needed.
  if (/iphone|ipad|ipod/i.test(userAgent)) return "ios";
  return "other";
}

/**
 * One link that opens directions to a point in the person's map app:
 * Android hands the point to the system (`geo:`), which opens the default map
 * app or asks which one (Google Maps, Waze…); iOS opens Apple Maps; anything
 * else gets Google Maps, which also works in a desktop browser.
 */
export function directionsHref(
  point: { lat: number; lng: number },
  label: string,
  platform: Platform,
): string {
  const lat = coord(point.lat);
  const lng = coord(point.lng);
  switch (platform) {
    case "android":
      return `geo:${lat},${lng}?q=${lat},${lng}(${encodeURIComponent(label)})`;
    case "ios":
      return `https://maps.apple.com/?daddr=${lat},${lng}`;
    default:
      return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  }
}
