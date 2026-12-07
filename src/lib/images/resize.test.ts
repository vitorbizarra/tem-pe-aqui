import { describe, expect, it } from "vitest";

import { fitWithin } from "./resize";

describe("fitWithin", () => {
  it.each([
    [4032, 3024, { width: 1200, height: 900 }],
    [3024, 4032, { width: 900, height: 1200 }],
    [1200, 1200, { width: 1200, height: 1200 }],
    [800, 600, { width: 800, height: 600 }],
    [5000, 10, { width: 1200, height: 2 }],
    [10000, 1, { width: 1200, height: 1 }],
  ])("%d×%d → %o", (width, height, expected) => {
    expect(fitWithin(width, height)).toEqual(expected);
  });

  it("accepts a custom limit", () => {
    expect(fitWithin(2000, 1000, 500)).toEqual({ width: 500, height: 250 });
  });

  it("rejects empty images", () => {
    expect(() => fitWithin(0, 100)).toThrow();
  });
});
