import { isCronRequest } from "@/lib/cron";
import { backfillTranslations } from "@/lib/translation/guide";

/** Hourly: translate anything published guides are still missing (Vercel Schedules, see vercel.json). */
export async function GET(request: Request) {
  if (!isCronRequest(request)) return new Response("Unauthorized", { status: 401 });
  const result = await backfillTranslations();
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
