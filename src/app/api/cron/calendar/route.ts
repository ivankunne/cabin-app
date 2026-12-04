import { syncAllFeeds } from "@/lib/calendar/sync";
import { isCronRequest } from "@/lib/cron";

/** Hourly calendar sync (Vercel Schedules, see vercel.json). */
export async function GET(request: Request) {
  if (!isCronRequest(request)) return new Response("Unauthorized", { status: 401 });
  const result = await syncAllFeeds();
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
