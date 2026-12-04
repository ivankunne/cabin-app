import "server-only";

/**
 * Finds a place's position with Kartverket's free address and place-name
 * registers. The street address is tried first, then the area ("Hemsedal").
 */
type Point = { latitude: number; longitude: number };

/**
 * Place names repeat all over Norway ("Hallingdal" is also a small valley in
 * Bygland), and results come back by text match, not importance. Prefer
 * places people stay in or around: towns, villages, valleys, municipalities.
 */
const PLACE_PRIORITY = [
  "By",
  "Tettsted",
  "Kommune",
  "Bygdelag (bygd)",
  "Tettbebyggelse",
  "Dalføre",
  "Fjellområde",
  "Øy",
  "Halvøy",
  "Fjord",
  "Innsjø",
  "Grend",
  "Dal",
];

export function pickPlace(
  candidates: { navneobjekttype?: string; skrivemåte?: string; representasjonspunkt?: { nord: number; øst: number } }[],
  query: string,
): Point | null {
  const q = query.trim().toLowerCase();
  const rank = (c: (typeof candidates)[number]) => {
    const type = PLACE_PRIORITY.indexOf(c.navneobjekttype ?? "");
    const exact = c.skrivemåte?.toLowerCase() === q ? 0 : 1;
    return exact * 100 + (type === -1 ? 50 : type);
  };
  const best = candidates.filter((c) => c.representasjonspunkt).sort((a, b) => rank(a) - rank(b))[0];
  return best?.representasjonspunkt ? { latitude: best.representasjonspunkt.nord, longitude: best.representasjonspunkt.øst } : null;
}

async function kartverket<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6_000), headers: { Accept: "application/json" } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export async function geocodeNorway(address: string | null, area: string | null): Promise<Point | null> {
  if (address?.trim()) {
    const data = await kartverket<{ adresser?: { representasjonspunkt?: { lat: number; lon: number } }[] }>(
      `https://ws.geonorge.no/adresser/v1/sok?sok=${encodeURIComponent(address.trim())}&treffPerSide=1&utkoordsys=4258`,
    );
    const point = data?.adresser?.[0]?.representasjonspunkt;
    if (point) return { latitude: point.lat, longitude: point.lon };
  }
  for (const name of [area, address?.split(",").at(-1)]) {
    const q = name?.replace(/\d{4}/g, "").trim();
    if (!q) continue;
    const data = await kartverket<{
      navn?: { navneobjekttype?: string; skrivemåte?: string; representasjonspunkt?: { nord: number; øst: number } }[];
    }>(`https://ws.geonorge.no/stedsnavn/v1/navn?sok=${encodeURIComponent(q)}&treffPerSide=25&utkoordsys=4258`);
    const best = pickPlace(data?.navn ?? [], q);
    if (best) return best;
  }
  return null;
}

/** Hourly: places with an address or area but no position yet get one (max a few per run). */
export async function geocodeMissing(limit = 20): Promise<number> {
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const admin = createAdminClient();
  const { data } = await admin
    .from("properties")
    .select("id, address, area")
    .is("latitude", null)
    .or("address.not.is.null,area.not.is.null")
    .limit(limit);
  let found = 0;
  for (const p of data ?? []) {
    const point = await geocodeNorway(p.address, p.area);
    if (!point) continue;
    await admin.from("properties").update({ latitude: point.latitude, longitude: point.longitude }).eq("id", p.id);
    found++;
  }
  return found;
}
