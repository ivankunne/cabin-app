import { type NextRequest, NextResponse } from "next/server";
import { GUEST_LOCALE_COOKIE, resolveGuestLocale } from "@/lib/i18n/guest-locale";
import { updateSession } from "@/lib/supabase/proxy";

const AUTH_PAGES = ["/login", "/signup"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Guest guide: /stay/{slug} → /stay/{slug}/{locale}. No session needed, so
  // guest requests never touch Supabase Auth.
  const stay = pathname.match(/^\/stay\/([a-z0-9-]+)\/?$/);
  if (stay) {
    const locale = resolveGuestLocale(
      request.cookies.get(GUEST_LOCALE_COOKIE)?.value,
      request.headers.get("accept-language"),
    );
    const url = request.nextUrl.clone();
    url.pathname = `/stay/${stay[1]}/${locale}`;
    return NextResponse.rewrite(url);
  }
  if (pathname.startsWith("/stay/")) return NextResponse.next();

  // Stay link for one booking: /s/{token} → /s/{token}/{locale}.
  const stayLink = pathname.match(/^\/s\/([a-f0-9]{32})\/?$/);
  if (stayLink) {
    const locale = resolveGuestLocale(
      request.cookies.get(GUEST_LOCALE_COOKIE)?.value,
      request.headers.get("accept-language"),
    );
    const url = request.nextUrl.clone();
    url.pathname = `/s/${stayLink[1]}/${locale}`;
    return NextResponse.rewrite(url);
  }
  if (pathname.startsWith("/s/")) return NextResponse.next();

  const { response, userId } = await updateSession(request);

  // Optimistic redirects. Real authorisation happens in the DAL and RLS.
  if (!userId && (pathname.startsWith("/app") || pathname.startsWith("/preview"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  // Never bounce away from a login page that is explaining a problem.
  if (userId && AUTH_PAGES.includes(pathname) && !request.nextUrl.searchParams.has("error")) {
    const url = request.nextUrl.clone();
    url.pathname = "/app";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/app/:path*", "/preview/:path*", "/login", "/signup", "/auth/:path*", "/stay/:path*", "/s/:path*"],
};
