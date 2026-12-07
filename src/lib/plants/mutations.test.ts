import { describe, expect, it } from "vitest";

import { toEwktPoint } from "./mutations";

describe("toEwktPoint", () => {
  it("puts longitude before latitude", () => {
    expect(toEwktPoint({ lat: -23.5505, lng: -46.6333 })).toBe("SRID=4326;POINT(-46.6333 -23.5505)");
  });
});
