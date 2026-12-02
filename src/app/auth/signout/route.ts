import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Ends the session and returns to login. Used when a valid session no longer
 * maps to an account we can serve (e.g. the user or their membership was
 * removed) — clearing the cookie here prevents a login ↔ app redirect loop.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const reason = request.nextUrl.searchParams.get("reason");
  const url = new URL("/login", request.nextUrl.origin);
  if (reason && /^[a-z-]{1,40}$/.test(reason)) url.searchParams.set("error", reason);
  return NextResponse.redirect(url);
}
