import { describe, expect, it } from "vitest";

import { plantErrorMessage, uploadErrorMessage } from "./errors";

describe("plantErrorMessage", () => {
  it("shows the rate limit message from the database", () => {
    expect(
      plantErrorMessage({
        code: "P0001",
        hint: "rate_limited",
        message: "Você atingiu o limite de 5 cadastros a cada 24 horas.",
      }),
    ).toBe("Você atingiu o limite de 5 cadastros a cada 24 horas.");
  });

  it("shows validation messages raised by our functions", () => {
    expect(plantErrorMessage({ code: "22023", message: "Envie de 1 a 3 fotos." })).toBe(
      "Envie de 1 a 3 fotos.",
    );
  });

  it("hides raw RLS messages", () => {
    expect(
      plantErrorMessage({
        code: "42501",
        message: 'new row violates row-level security policy for table "plants"',
      }),
    ).toMatch(/Algo deu errado/);
  });

  it("shows our duplicate species message but hides raw unique violations", () => {
    expect(plantErrorMessage({ code: "23505", message: "Essa espécie já existe ou já foi sugerida." })).toBe(
      "Essa espécie já existe ou já foi sugerida.",
    );
    expect(
      plantErrorMessage({
        code: "23505",
        message: 'duplicate key value violates unique constraint "species_scientific_name_key"',
      }),
    ).toMatch(/Algo deu errado/);
  });

  it("explains expired sessions", () => {
    expect(plantErrorMessage({ code: "PGRST303", message: "JWT expired" })).toMatch(/sessão expirou/);
  });

  it.each([
    [null],
    [undefined],
    ["boom"],
    [new TypeError("Failed to fetch")],
    [{ code: "XX000", message: "internal" }],
  ])("falls back to a generic message for %o", (error) => {
    expect(plantErrorMessage(error)).toMatch(/Algo deu errado/);
  });
});

describe("uploadErrorMessage", () => {
  it("mentions the upload limit on 403", () => {
    expect(uploadErrorMessage({ statusCode: "403" })).toMatch(/20 fotos/);
  });

  it("falls back to a connection message", () => {
    expect(uploadErrorMessage(new TypeError("Failed to fetch"))).toMatch(/conexão/);
  });
});
