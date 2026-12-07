import { describe, expect, it } from "vitest";

import { boundsKey, normalizeBounds } from "./bounds";

describe("normalizeBounds", () => {
  it("keeps valid bounds, rounded to 5 decimals", () => {
    expect(
      normalizeBounds({ minLat: -23.5612345, minLng: -46.6412345, maxLat: -23.54, maxLng: -46.62 }),
    ).toEqual({
      minLat: -23.56123,
      minLng: -46.64123,
      maxLat: -23.54,
      maxLng: -46.62,
    });
  });

  it("clamps wrapped longitudes and polar latitudes", () => {
    expect(normalizeBounds({ minLat: -95, minLng: -200, maxLat: 91, maxLng: 540 })).toEqual({
      minLat: -90,
      minLng: -180,
      maxLat: 90,
      maxLng: 180,
    });
  });
});

describe("boundsKey", () => {
  it("includes filters so a filter change triggers a new request", () => {
    const bounds = { minLat: 1, minLng: 2, maxLat: 3, maxLng: 4 };
    expect(boundsKey(bounds, null, "cha")).toBe("1|2|3|4||cha");
    expect(boundsKey(bounds, null, "cha")).not.toBe(boundsKey(bounds, null, "fruta"));
  });
});
