import { describe, expect, it } from "vitest";

import { mapLinks } from "./map-links";

describe("mapLinks", () => {
  const links = mapLinks({ lat: -23.550512345678, lng: -46.633308765432 }, "Pé de Arruda");
  const href = (app: string) => links.find((link) => link.app === app)?.href;

  it("builds directions links for each app", () => {
    expect(href("google")).toBe("https://www.google.com/maps/dir/?api=1&destination=-23.550512,-46.633309");
    expect(href("waze")).toBe("https://waze.com/ul?ll=-23.550512,-46.633309&navigate=yes");
    expect(href("apple")).toBe("https://maps.apple.com/?daddr=-23.550512,-46.633309");
  });

  it("labels the geo link and escapes the label", () => {
    expect(href("geo")).toBe("geo:-23.550512,-46.633309?q=-23.550512,-46.633309(P%C3%A9%20de%20Arruda)");
  });
});
