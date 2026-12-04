import { revalidateTag } from "next/cache";
import { geocodeMissing } from "@/lib/conditions/geocode";
import { isCronRequest } from "@/lib/cron";
import { backfillTranslations } from "@/lib/translation/guide";

/**
 * Hourly upkeep (Vercel Schedules, see vercel.json): translate anything
 * published guides are missing, and place new addresses on the map so guests
 * get weather and daylight.
 */
export async function GET(request: Request) {
  if (!isCronRequest(request)) return new Response("Unauthorized", { status: 401 });
  const translations = await backfillTranslations();
  const located = await geocodeMissing();
  // Positions are part of every guide; refresh them lazily.
  if (located > 0) revalidateTag("guides", "max");
  return Response.json({ ...translations, located }, { headers: { "Cache-Control": "no-store" } });
}
