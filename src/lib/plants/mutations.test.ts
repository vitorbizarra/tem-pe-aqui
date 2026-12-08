import { describe, expect, it } from "vitest";

import { hasMoved, toEwktPoint } from "./mutations";

describe("toEwktPoint", () => {
  it("puts longitude before latitude", () => {
    expect(toEwktPoint({ lat: -23.5505, lng: -46.6333 })).toBe("SRID=4326;POINT(-46.6333 -23.5505)");
  });
});

describe("hasMoved", () => {
  const saved = { lat: -23.5612, lng: -46.656 };

  it("ignores float noise from the map", () => {
    expect(hasMoved(saved, { lat: -23.5612000000001, lng: -46.6559999999999 })).toBe(false);
  });

  it("detects a real move", () => {
    expect(hasMoved(saved, { lat: -23.5613, lng: -46.656 })).toBe(true);
  });
});
