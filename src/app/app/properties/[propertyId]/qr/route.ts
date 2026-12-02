import { getProperty } from "@/lib/data/properties";
import { slugify } from "@/lib/domain/slug";
import { siteUrl } from "@/lib/env";
import { qrPng, qrSvg } from "@/lib/qr";

/** Downloadable QR code for a property's guide (SVG for print shops, PNG for everything else). */
export async function GET(request: Request, { params }: RouteContext<"/app/properties/[propertyId]/qr">) {
  const { propertyId } = await params;
  const property = await getProperty(propertyId);
  const url = `${siteUrl()}/stay/${property.slug}`;
  const format = new URL(request.url).searchParams.get("format") === "svg" ? "svg" : "png";
  const filename = `qr-${slugify(property.name) || "guide"}.${format}`;
  const headers = {
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Cache-Control": "private, no-store",
  };
  if (format === "svg") {
    return new Response(await qrSvg(url), { headers: { ...headers, "Content-Type": "image/svg+xml" } });
  }
  return new Response(new Uint8Array(await qrPng(url)), { headers: { ...headers, "Content-Type": "image/png" } });
}
