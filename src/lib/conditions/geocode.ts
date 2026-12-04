import "server-only";

/**
 * Finds a place's position with Kartverket's free address and place-name
 * registers. The street address is tried first, then the area ("Hemsedal").
 */
type Point = { latitude: number; longitude: number };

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
    const data = await kartverket<{ navn?: { representasjonspunkt?: { nord: number; øst: number } }[] }>(
      `https://ws.geonorge.no/stedsnavn/v1/navn?sok=${encodeURIComponent(q)}&treffPerSide=1&utkoordsys=4258`,
    );
    const point = data?.navn?.[0]?.representasjonspunkt;
    if (point) return { latitude: point.nord, longitude: point.øst };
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
