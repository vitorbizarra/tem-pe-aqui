/** Zoom and pan of a photo, relative to the center of the viewer. */
export type View = { scale: number; x: number; y: number };
export type Size = { width: number; height: number };
export type Point = { x: number; y: number };

export const MIN_SCALE = 1;
export const MAX_SCALE = 5;
export const RESET: View = { scale: 1, x: 0, y: 0 };

// `+ 0` turns -0 into 0, so a centered photo is exactly { x: 0, y: 0 }.
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value)) + 0;

/**
 * Keeps the photo covering the viewer when zoomed in: it can be dragged until
 * its edge reaches the viewer's edge, not further. At scale 1 it is centered.
 */
export function clampPan(view: View, image: Size, viewer: Size): View {
  const maxX = Math.max(0, (image.width * view.scale - viewer.width) / 2);
  const maxY = Math.max(0, (image.height * view.scale - viewer.height) / 2);
  return { scale: view.scale, x: clamp(view.x, -maxX, maxX), y: clamp(view.y, -maxY, maxY) };
}

/**
 * Zooms to `scale` keeping `point` (relative to the viewer's center) still,
 * like a pinch or a mouse wheel over that spot.
 */
export function zoomAt(view: View, scale: number, point: Point, image: Size, viewer: Size): View {
  const next = clamp(scale, MIN_SCALE, MAX_SCALE);
  const ratio = next / view.scale;
  return clampPan(
    { scale: next, x: point.x - (point.x - view.x) * ratio, y: point.y - (point.y - view.y) * ratio },
    image,
    viewer,
  );
}
