import { describe, expect, it } from "vitest";

import { detectPlatform, directionsHref } from "./map-links";

const POINT = { lat: -23.550512345678, lng: -46.633308765432 };

describe("directionsHref", () => {
  it("hands the point to the system on Android, with an escaped label", () => {
    expect(directionsHref(POINT, "Pé de Arruda", "android")).toBe(
      "geo:-23.550512,-46.633309?q=-23.550512,-46.633309(P%C3%A9%20de%20Arruda)",
    );
  });

  it("opens Apple Maps on iOS and Google Maps elsewhere", () => {
    expect(directionsHref(POINT, "x", "ios")).toBe("https://maps.apple.com/?daddr=-23.550512,-46.633309");
    expect(directionsHref(POINT, "x", "other")).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=-23.550512,-46.633309",
    );
  });
});

describe("detectPlatform", () => {
  it("tells Android, iOS and the rest apart", () => {
    expect(detectPlatform("Mozilla/5.0 (Linux; Android 14; Pixel 8)")).toBe("android");
    expect(detectPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe("ios");
    expect(detectPlatform("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("other");
  });
});
