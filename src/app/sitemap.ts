import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${siteUrl()}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${siteUrl()}/personvern`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl()}/vilkar`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
