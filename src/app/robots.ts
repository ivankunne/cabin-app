import type { MetadataRoute } from "next";
import { isProduction, siteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  // Non-production deployments are never indexed (STAGING.md §7).
  if (!isProduction()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Guest guides contain access details; the app is private.
      disallow: ["/app", "/stay", "/s/", "/c/", "/invite", "/preview", "/api", "/auth"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
