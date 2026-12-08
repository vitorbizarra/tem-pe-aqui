import { describe, expect, it } from "vitest";

import { formatDate, formatDistance, formatLastConfirmed } from "./format";

describe("formatDistance", () => {
  it.each([
    [0, "10 m"],
    [4, "10 m"],
    [84, "80 m"],
    [125, "130 m"],
    [996, "1,0 km"],
    [1000, "1,0 km"],
    [1240, "1,2 km"],
    [9960, "10,0 km"],
    [15400, "15 km"],
  ])("%d m → %s", (meters, expected) => {
    expect(formatDistance(meters)).toBe(expected);
  });

  it.each([[-1], [Number.NaN], [Number.POSITIVE_INFINITY]])("returns empty for %d", (meters) => {
    expect(formatDistance(meters)).toBe("");
  });
});

describe("formatLastConfirmed", () => {
  const now = new Date("2026-12-07T15:00:00Z");

  it.each([
    ["2026-12-07T09:00:00Z", "Confirmado hoje"],
    ["2026-12-06T10:00:00Z", "Confirmado ontem"],
    ["2026-11-25T15:00:00Z", "Confirmado há 12 dias"],
    ["2026-10-09T15:00:00Z", "Confirmado há 59 dias"],
    ["2026-09-01T15:00:00Z", "Confirmado há 3 meses"],
    ["2025-11-01T15:00:00Z", "Confirmado há mais de um ano"],
  ])("%s → %s", (input, expected) => {
    expect(formatLastConfirmed(input, now)).toBe(expected);
  });

  it("treats future dates as today", () => {
    expect(formatLastConfirmed("2026-12-08T00:00:00Z", now)).toBe("Confirmado hoje");
  });

  it("returns empty for invalid dates", () => {
    expect(formatLastConfirmed("not a date", now)).toBe("");
  });
});

describe("formatDate", () => {
  it("uses Brasília time", () => {
    // 01:30 UTC on the 8th is still the 7th in Brasília.
    expect(formatDate("2026-12-08T01:30:00Z")).toBe("7 de dez. de 2026");
  });

  it("returns empty for an invalid date", () => {
    expect(formatDate("not a date")).toBe("");
  });
});
