import { afterEach, describe, expect, it, vi } from "vitest";

import { GeolocationFailure, geolocationFailureFromCode, getCurrentPosition } from "./geolocation";

describe("geolocationFailureFromCode", () => {
  it.each([
    [1, "denied", /não permitiu/],
    [2, "unavailable", /GPS/],
    [3, "timeout", /demorou/],
  ])("code %d → %s", (code, reason, message) => {
    const failure = geolocationFailureFromCode(code);
    expect(failure.reason).toBe(reason);
    expect(failure.message).toMatch(message);
  });
});

describe("getCurrentPosition", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rejects when the browser has no geolocation", async () => {
    vi.stubGlobal("navigator", {});
    await expect(getCurrentPosition()).rejects.toMatchObject({ reason: "unsupported" });
  });

  it("resolves with lat, lng and accuracy", async () => {
    vi.stubGlobal("navigator", {
      geolocation: {
        getCurrentPosition: (success: PositionCallback) =>
          success({ coords: { latitude: -23.55, longitude: -46.63, accuracy: 12 } } as GeolocationPosition),
      },
    });
    await expect(getCurrentPosition()).resolves.toEqual({ lat: -23.55, lng: -46.63, accuracy: 12 });
  });

  it("maps a permission error to a Portuguese message", async () => {
    vi.stubGlobal("navigator", {
      geolocation: {
        getCurrentPosition: (_: PositionCallback, error: PositionErrorCallback) =>
          error({ code: 1 } as GeolocationPositionError),
      },
    });
    const promise = getCurrentPosition();
    await expect(promise).rejects.toBeInstanceOf(GeolocationFailure);
    await expect(promise).rejects.toMatchObject({ reason: "denied" });
  });
});
