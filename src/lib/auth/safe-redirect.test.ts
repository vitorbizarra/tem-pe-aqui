import { describe, expect, it } from "vitest";

import { safeRedirectPath } from "./safe-redirect";

describe("safeRedirectPath", () => {
  it.each([
    ["/", "/"],
    ["/cadastrar", "/cadastrar"],
    ["/pe/123?foto=2#topo", "/pe/123?foto=2#topo"],
  ])("keeps the relative path %s", (input, expected) => {
    expect(safeRedirectPath(input)).toBe(expected);
  });

  it.each([
    [null],
    [undefined],
    [""],
    ["https://evil.example"],
    ["//evil.example"],
    ["/\\evil.example"],
    ["\\\\evil.example"],
    ["javascript:alert(1)"],
    ["cadastrar"],
    ["/pe/1\nSet-Cookie: x=1"],
    ["/" + "a".repeat(600)],
  ])("falls back for %j", (input) => {
    expect(safeRedirectPath(input)).toBe("/");
  });

  it("uses the given fallback", () => {
    expect(safeRedirectPath("https://evil.example", "/entrar")).toBe("/entrar");
  });
});
