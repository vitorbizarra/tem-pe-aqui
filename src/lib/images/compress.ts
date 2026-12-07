import { fitWithin } from "./resize";

/** Matches the plant-photos bucket limit. */
export const MAX_PHOTO_BYTES = 1024 * 1024;
const QUALITIES = [0.75, 0.6, 0.45];

export class PhotoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PhotoError";
  }
}

/**
 * Turns a photo picked by the user into a WebP of at most 1200 px and 1 MB.
 *
 * The image is decoded and redrawn on a canvas, so the output carries no
 * metadata: EXIF (including GPS) is dropped. Orientation is applied while
 * decoding, so rotated phone photos stay upright.
 *
 * Browsers that cannot encode WebP from a canvas (Safari returns PNG) use a
 * WebAssembly encoder, loaded only when needed.
 */
export async function compressPhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) {
    throw new PhotoError("Esse arquivo não é uma imagem.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PhotoError(
      "Não foi possível abrir essa foto. Tente outra, ou tire a foto direto pela câmera do site.",
    );
  }

  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new PhotoError("Seu navegador não conseguiu processar a foto.");
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  for (const quality of QUALITIES) {
    const blob = await encodeWebp(canvas, context, quality);
    if (blob.size <= MAX_PHOTO_BYTES) return blob;
  }
  throw new PhotoError("A foto ficou grande demais mesmo depois de reduzida. Tente outra foto.");
}

let nativeWebp: boolean | undefined;

async function encodeWebp(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  quality: number,
): Promise<Blob> {
  if (nativeWebp !== false) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
    nativeWebp = blob?.type === "image/webp";
    if (blob && nativeWebp) return blob;
  }

  try {
    const { default: encode } = await import("@jsquash/webp/encode");
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const buffer = await encode(imageData, { quality: Math.round(quality * 100) });
    return new Blob([buffer], { type: "image/webp" });
  } catch {
    throw new PhotoError("Seu navegador não conseguiu converter a foto. Tente atualizar o navegador.");
  }
}
