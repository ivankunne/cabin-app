import { getSessionUser } from "@/lib/auth/dal";
import { countUnread } from "@/lib/data/notifications";

/** Unread count for the bell (polled by the host app). */
export async function GET() {
  if (!(await getSessionUser())) return Response.json({ count: 0 }, { status: 401 });
  return Response.json({ count: await countUnread() }, { headers: { "Cache-Control": "no-store" } });
}
