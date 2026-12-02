/** Browser-only helpers for preparing user files before upload. */

export type PreparedFile = { name: string; mediaType: string; data: string; size: number };

export const MAX_PDF_BYTES = 3 * 1024 * 1024;

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Downscale to `maxDimension` and re-encode as JPEG. Strips EXIF (incl. GPS). */
export async function resizeImage(
  file: Blob,
  maxDimension: number,
  quality = 0.85,
): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Encoding failed"))), "image/jpeg", quality),
  );
  return { blob, width, height };
}

/** Prepares a PDF or image for the extraction endpoint. Throws a user-facing message. */
export async function prepareForExtraction(file: File): Promise<PreparedFile> {
  if (file.type === "application/pdf") {
    if (file.size > MAX_PDF_BYTES) throw new Error(`«${file.name}» er større enn 3 MB.`);
    return { name: file.name, mediaType: file.type, data: await blobToBase64(file), size: file.size };
  }
  if (file.type.startsWith("image/")) {
    const { blob } = await resizeImage(file, 1800, 0.82);
    return { name: file.name, mediaType: "image/jpeg", data: await blobToBase64(blob), size: blob.size };
  }
  throw new Error(`«${file.name}» er ikke en PDF eller et bilde.`);
}
