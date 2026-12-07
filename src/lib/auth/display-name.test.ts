import { describe, expect, it } from "vitest";

import { displayFirstName, initialOf } from "./display-name";

describe("displayFirstName", () => {
  it("returns the first word", () => {
    expect(displayFirstName("  Maria da Silva ")).toBe("Maria");
  });

  it.each([[undefined], [null], [""], ["   "], [42]])("falls back for %j", (input) => {
    expect(displayFirstName(input)).toBe("Você");
  });

  it("caps very long names", () => {
    expect(displayFirstName("A".repeat(100))).toHaveLength(24);
  });
});

describe("initialOf", () => {
  it("uppercases the first letter, including accented ones", () => {
    expect(initialOf("élida")).toBe("É");
  });

  it("returns a placeholder for empty names", () => {
    expect(initialOf("")).toBe("?");
  });
});
