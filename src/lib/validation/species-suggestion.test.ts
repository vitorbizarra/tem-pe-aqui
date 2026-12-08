import { describe, expect, it } from "vitest";

import { speciesSuggestionSchema, splitNames } from "./species-suggestion";

const valid = {
  mainCommonName: "  Boldo-miúdo ",
  scientificName: "",
  otherNames: "",
  tagSlugs: ["cha"],
  description: "",
};

describe("splitNames", () => {
  it("splits on commas, semicolons and line breaks", () => {
    expect(splitNames("boldo-baiano, boldo do chile\nfalso boldo; tapete")).toEqual([
      "boldo-baiano",
      "boldo do chile",
      "falso boldo",
      "tapete",
    ]);
  });

  it("drops blanks, extra spaces and repeated names", () => {
    expect(splitNames(" ,  Boldo   baiano ,,boldo baiano\n\n")).toEqual(["Boldo baiano"]);
  });
});

describe("speciesSuggestionSchema", () => {
  it("trims and turns empty optional fields into null", () => {
    expect(speciesSuggestionSchema.parse(valid)).toEqual({
      mainCommonName: "Boldo-miúdo",
      scientificName: null,
      otherNames: [],
      tagSlugs: ["cha"],
      description: null,
    });
  });

  it("requires the common name", () => {
    const result = speciesSuggestionSchema.safeParse({ ...valid, mainCommonName: " a " });
    expect(result.error?.issues[0]?.message).toBe("Escreva o nome popular da planta.");
  });

  it("rejects a too short scientific name", () => {
    const result = speciesSuggestionSchema.safeParse({ ...valid, scientificName: "ab" });
    expect(result.error?.issues[0]?.message).toBe("O nome científico parece curto demais.");
  });

  it("limits other names to 10", () => {
    const names = Array.from({ length: 11 }, (_, index) => `nome ${index}`).join(",");
    const result = speciesSuggestionSchema.safeParse({ ...valid, otherNames: names });
    expect(result.error?.issues[0]?.message).toBe("Escreva no máximo 10 outros nomes.");
  });

  it("rejects one-letter other names", () => {
    const result = speciesSuggestionSchema.safeParse({ ...valid, otherNames: "boldo, x" });
    expect(result.error?.issues[0]?.message).toBe("Cada nome precisa ter pelo menos 2 letras.");
  });
});
