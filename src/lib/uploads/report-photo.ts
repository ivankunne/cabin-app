import "server-only";
import { PHOTO_BUCKET } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";

const MAX_BYTES = 3 * 1024 * 1024;

/**
 * Stores a photo attached to a guest or cleaner report. Browsers resize and
 * re-encode to JPEG before upload (which also strips location data); the
 * server only accepts real JPEGs within the size limit.
 */
export async function storeReportPhoto(
  file: unknown,
  scope: { organizationId: string; propertyId: string },
): Promise<{ ok: true; path: string } | { ok: false; status: number; code: string }> {
  if (!(file instanceof File)) return { ok: false, status: 400, code: "missing_file" };
  if (file.size === 0 || file.size > MAX_BYTES) return { ok: false, status: 413, code: "too_large" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!isJpeg) return { ok: false, status: 415, code: "not_jpeg" };

  const path = `${scope.organizationId}/${scope.propertyId}/reports/${crypto.randomUUID()}.jpg`;
  const { error } = await createAdminClient()
    .storage.from(PHOTO_BUCKET)
    .upload(path, bytes, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
  if (error) {
    console.error("report photo upload failed", error);
    return { ok: false, status: 500, code: "failed" };
  }
  return { ok: true, path };
}

/** A report may only reference a photo stored for that same property. */
export function isReportPhotoFor(path: string | undefined | null, scope: { organizationId: string; propertyId: string }) {
  return !path || new RegExp(`^${scope.organizationId}/${scope.propertyId}/reports/[0-9a-f-]{36}\\.jpg$`).test(path);
}
