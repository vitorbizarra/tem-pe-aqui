import { describe, expect, it } from "vitest";

import { plantPhotoUrl } from "./photos";

describe("plantPhotoUrl", () => {
  const path = "f0000000-0000-4000-8000-000000000001.webp";

  it("builds the public Storage URL", () => {
    expect(plantPhotoUrl("http://127.0.0.1:54321", path)).toBe(
      `http://127.0.0.1:54321/storage/v1/object/public/plant-photos/${path}`,
    );
  });

  it("ignores a trailing slash in the project URL", () => {
    expect(plantPhotoUrl("https://abc.supabase.co/", path)).toBe(
      `https://abc.supabase.co/storage/v1/object/public/plant-photos/${path}`,
    );
  });

  it("encodes unexpected characters instead of building a different path", () => {
    expect(plantPhotoUrl("https://abc.supabase.co", "../x.webp")).toBe(
      "https://abc.supabase.co/storage/v1/object/public/plant-photos/..%2Fx.webp",
    );
  });
});
