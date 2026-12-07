import { describe, expect, it } from "vitest";

import { mapFiltersToQuery, parseMapFilters } from "./map-filters";

const SPECIES_ID = "4f9c2a51-6d3e-4b8a-9c1f-2e7d5a0b3c4d";

describe("parseMapFilters", () => {
  it("reads species and tag from a record", () => {
    expect(parseMapFilters({ especie: SPECIES_ID, uso: "cha" })).toEqual({
      speciesId: SPECIES_ID,
      tag: "cha",
    });
  });

  it("reads from URLSearchParams", () => {
    expect(parseMapFilters(new URLSearchParams(`especie=${SPECIES_ID}`))).toEqual({
      speciesId: SPECIES_ID,
      tag: null,
    });
  });

  it("uses the first value of repeated params", () => {
    expect(parseMapFilters({ uso: ["fruta", "cha"] }).tag).toBe("fruta");
  });

  it.each([
    [{ especie: "123" }],
    [{ especie: "'; drop table plants; --" }],
    [{ uso: "CHA" }],
    [{ uso: "cha-verde" }],
    [{ uso: "" }],
    [{}],
  ])("drops invalid or missing values: %j", (input) => {
    expect(parseMapFilters(input)).toEqual({ speciesId: null, tag: null });
  });
});

describe("mapFiltersToQuery", () => {
  it("builds a query string", () => {
    expect(mapFiltersToQuery({ speciesId: SPECIES_ID, tag: "panc" })).toBe(`?especie=${SPECIES_ID}&uso=panc`);
  });

  it("returns empty string without filters", () => {
    expect(mapFiltersToQuery({ speciesId: null, tag: null })).toBe("");
  });

  it("round-trips through parseMapFilters", () => {
    const filters = { speciesId: SPECIES_ID, tag: "religioso" };
    expect(parseMapFilters(new URLSearchParams(mapFiltersToQuery(filters)))).toEqual(filters);
  });
});
