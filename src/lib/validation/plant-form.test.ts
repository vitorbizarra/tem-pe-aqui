import { describe, expect, it } from "vitest";

import { firstIssue, newPlantSchema, plantDetailsSchema } from "./plant-form";

const valid = {
  speciesId: "4f9c2a51-6d3e-4b8a-9c1f-2e7d5a0b3c4d",
  location: { lat: -23.55, lng: -46.63 },
  precision: "exact",
  isPrivateProperty: false,
  notes: "  Perto do ponto de ônibus.  ",
  photoCount: 2,
};

describe("newPlantSchema", () => {
  it("accepts a valid plant and trims notes", () => {
    const result = newPlantSchema.parse(valid);
    expect(result.notes).toBe("Perto do ponto de ônibus.");
  });

  it("turns blank notes into null", () => {
    expect(newPlantSchema.parse({ ...valid, notes: "   " }).notes).toBeNull();
  });

  it.each([
    [{ speciesId: "" }, "Escolha a planta."],
    [{ photoCount: 0 }, "Adicione pelo menos uma foto."],
    [{ photoCount: 4 }, "Adicione no máximo 3 fotos."],
    [{ notes: "a".repeat(501) }, "As observações podem ter até 500 caracteres."],
  ])("rejects %o", (override, message) => {
    const result = newPlantSchema.safeParse({ ...valid, ...override });
    expect(result.success).toBe(false);
    if (!result.success) expect(firstIssue(result.error)).toBe(message);
  });

  it.each([[{ lat: 91, lng: 0 }], [{ lat: 0, lng: -181 }], [{ lat: Number.NaN, lng: 0 }]])(
    "rejects invalid location %o",
    (location) => {
      expect(newPlantSchema.safeParse({ ...valid, location }).success).toBe(false);
    },
  );

  it("rejects unknown precision", () => {
    expect(newPlantSchema.safeParse({ ...valid, precision: "fuzzy" }).success).toBe(false);
  });
});

describe("plantDetailsSchema", () => {
  it("does not require species or photos", () => {
    const { speciesId: _speciesId, photoCount: _photoCount, ...details } = valid;
    expect(plantDetailsSchema.safeParse(details).success).toBe(true);
  });
});
