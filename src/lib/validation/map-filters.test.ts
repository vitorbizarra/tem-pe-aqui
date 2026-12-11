import { describe, expect, it } from "vitest";

import { mapFiltersToQuery, mapHref, parseMapFilters, parsePlantParam, plantHref } from "./map-filters";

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

describe("plant links", () => {
  const PLANT_ID = "0b6d7c1e-3f2a-4e5b-8c9d-1a2b3c4d5e6f";

  it("reads a valid plant id and drops anything else", () => {
    expect(parsePlantParam({ pe: PLANT_ID })).toBe(PLANT_ID);
    expect(parsePlantParam({ pe: "not-a-uuid" })).toBeNull();
    expect(parsePlantParam({})).toBeNull();
  });

  it("keeps the filters when opening a plant", () => {
    expect(mapHref({ speciesId: SPECIES_ID, tag: "cha" }, PLANT_ID)).toBe(
      `/mapa?especie=${SPECIES_ID}&uso=cha&pe=${PLANT_ID}`,
    );
    expect(mapHref({ speciesId: null, tag: null }, PLANT_ID)).toBe(`/mapa?pe=${PLANT_ID}`);
    expect(mapHref({ speciesId: null, tag: "cha" })).toBe("/mapa?uso=cha");
    expect(plantHref(PLANT_ID)).toBe(`/mapa?pe=${PLANT_ID}`);
  });
});
