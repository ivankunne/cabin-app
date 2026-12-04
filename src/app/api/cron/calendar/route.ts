import { timingSafeEqual } from "node:crypto";
import { syncAllFeeds } from "@/lib/calendar/sync";

/**
 * Hourly calendar sync (Vercel Schedules, see vercel.json). Public route, so
 * every request must carry the CRON_SECRET that Vercel sends.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  if (
    !secret ||
    secret.length < 16 ||
    given.length !== expected.length ||
    !timingSafeEqual(Buffer.from(given), Buffer.from(expected))
  ) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await syncAllFeeds();
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
