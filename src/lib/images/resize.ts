/** Longest side of an uploaded photo, in pixels. */
export const MAX_PHOTO_SIDE = 1200;

/** Scales width × height down to fit within maxSide, keeping the aspect ratio. Never scales up. */
export function fitWithin(width: number, height: number, maxSide: number = MAX_PHOTO_SIDE) {
  if (width <= 0 || height <= 0) throw new Error("Invalid image size");
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
