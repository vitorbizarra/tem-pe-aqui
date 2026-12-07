export const PLANT_PHOTOS_BUCKET = "plant-photos";

/** Public URL of a plant photo stored in the public bucket. */
export function plantPhotoUrl(supabaseUrl: string, storagePath: string): string {
  const base = supabaseUrl.replace(/\/+$/, "");
  return `${base}/storage/v1/object/public/${PLANT_PHOTOS_BUCKET}/${encodeURIComponent(storagePath)}`;
}
