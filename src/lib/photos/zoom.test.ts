import { describe, expect, it } from "vitest";

import { clampPan, MAX_SCALE, RESET, zoomAt } from "./zoom";

const VIEWER = { width: 400, height: 800 };
const IMAGE = { width: 400, height: 300 }; // a landscape photo fitted to the width

describe("zoomAt", () => {
  it("keeps the touched point still", () => {
    const point = { x: 100, y: 50 };
    const view = zoomAt(RESET, 2, point, IMAGE, VIEWER);
    expect(view.scale).toBe(2);
    // 100px right of the center at 1x is 200px right of the image center at 2x: the image moves 100px left.
    expect(view.x).toBe(-100);
  });

  it("stays within the zoom limits", () => {
    expect(zoomAt(RESET, 0.2, { x: 0, y: 0 }, IMAGE, VIEWER).scale).toBe(1);
    expect(zoomAt(RESET, 50, { x: 0, y: 0 }, IMAGE, VIEWER).scale).toBe(MAX_SCALE);
  });

  it("recenters when zooming back out", () => {
    const zoomed = zoomAt(RESET, 3, { x: 150, y: 100 }, IMAGE, VIEWER);
    expect(zoomAt(zoomed, 1, { x: 0, y: 0 }, IMAGE, VIEWER)).toEqual(RESET);
  });
});

describe("clampPan", () => {
  it("lets the photo move only until its edge meets the viewer's edge", () => {
    // At 2x the image is 800x600: 200px spare on each side horizontally, none vertically (600 < 800).
    expect(clampPan({ scale: 2, x: 500, y: 300 }, IMAGE, VIEWER)).toEqual({ scale: 2, x: 200, y: 0 });
    expect(clampPan({ scale: 2, x: -500, y: -300 }, IMAGE, VIEWER)).toEqual({ scale: 2, x: -200, y: 0 });
  });
});
