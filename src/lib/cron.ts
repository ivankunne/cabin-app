import "server-only";
import { timingSafeEqual } from "node:crypto";

/** Scheduled routes are public URLs: only Vercel's scheduler knows CRON_SECRET. */
export function isCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  return given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}
