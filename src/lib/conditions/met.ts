import "server-only";
import { cacheLife } from "next/cache";
import { siteUrl } from "@/lib/env";

/**
 * Weather, official warnings and daylight from MET Norway (the data behind
 * Yr) — free, but MET asks every app to identify itself and to cache.
 */
const userAgent = () => `Hostwell/1.0 (+${siteUrl()})`;
/** MET asks for at most four decimals; two (~1 km) also makes caching effective. */
const round = (n: number) => Math.round(n * 100) / 100;

async function met<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`https://api.met.no/weatherapi/${path}`, {
      headers: { "User-Agent": userAgent(), Accept: "application/json" },
      signal: AbortSignal.timeout(6_000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export type WeatherKind = "clear" | "partly" | "cloudy" | "fog" | "rain" | "sleet" | "snow" | "thunder";

/** MET symbol codes ("lightrainshowers_day") → a handful of kinds we have words and icons for. */
export function weatherKind(symbol: string): WeatherKind {
  const s = symbol.replace(/_(day|night|polartwilight)$/, "");
  if (s.includes("thunder")) return "thunder";
  if (s.includes("sleet")) return "sleet";
  if (s.includes("snow")) return "snow";
  if (s.includes("rain")) return "rain";
  if (s === "fog") return "fog";
  if (s === "clearsky" || s === "fair") return s === "fair" ? "partly" : "clear";
  if (s === "partlycloudy") return "partly";
  return "cloudy";
}

export type Forecast = {
  now: { temp: number; kind: WeatherKind; night: boolean; wind: number };
  days: { date: string; min: number; max: number; kind: WeatherKind; precipitation: number }[];
};

type Locationforecast = {
  properties: {
    timeseries: {
      time: string;
      data: {
        instant: { details: { air_temperature: number; wind_speed: number } };
        next_1_hours?: { summary: { symbol_code: string }; details: { precipitation_amount?: number } };
        next_6_hours?: { summary: { symbol_code: string }; details: { precipitation_amount?: number } };
        next_12_hours?: { summary: { symbol_code: string } };
      };
    }[];
  };
};

const osloDate = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Oslo" });
const osloHour = (iso: string) => Number(new Date(iso).toLocaleTimeString("sv-SE", { timeZone: "Europe/Oslo", hour: "2-digit" }));

export async function getForecast(lat: number, lon: number): Promise<Forecast | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 7200 });
  const data = await met<Locationforecast>(`locationforecast/2.0/compact?lat=${round(lat)}&lon=${round(lon)}`);
  const series = data?.properties.timeseries;
  if (!series?.length) return null;

  const first = series[0];
  const nowSymbol = first.data.next_1_hours?.summary.symbol_code ?? first.data.next_6_hours?.summary.symbol_code ?? "cloudy";
  const byDay = new Map<string, typeof series>();
  for (const point of series) byDay.set(osloDate(point.time), [...(byDay.get(osloDate(point.time)) ?? []), point]);

  const days = [...byDay.entries()].slice(0, 4).map(([date, points]) => {
    const temps = points.map((p) => p.data.instant.details.air_temperature);
    // The day's look: the symbol around midday, or the first one we have.
    const midday = points.find((p) => osloHour(p.time) >= 12 && p.data.next_6_hours) ?? points.find((p) => p.data.next_6_hours);
    const symbol = midday?.data.next_6_hours?.summary.symbol_code ?? midday?.data.next_1_hours?.summary.symbol_code ?? "cloudy";
    const precipitation = points.reduce((sum, p) => sum + (p.data.next_1_hours?.details.precipitation_amount ?? 0), 0);
    return {
      date,
      min: Math.round(Math.min(...temps)),
      max: Math.round(Math.max(...temps)),
      kind: weatherKind(symbol),
      precipitation: Math.round(precipitation * 10) / 10,
    };
  });

  return {
    now: {
      temp: Math.round(first.data.instant.details.air_temperature),
      kind: weatherKind(nowSymbol),
      night: nowSymbol.endsWith("_night"),
      wind: Math.round(first.data.instant.details.wind_speed),
    },
    days,
  };
}

export type WarningLevel = "yellow" | "orange" | "red";
export type Warning = { event: string; level: WarningLevel; start: string | null; end: string | null };

type MetAlerts = {
  features?: {
    properties: { event: string; awareness_level: string };
    when?: { interval?: [string, string] };
  }[];
};

/** Official MET weather warnings covering this spot (gale, ice, avalanche danger …). */
export async function getWarnings(lat: number, lon: number): Promise<Warning[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  const data = await met<MetAlerts>(`metalerts/2.0/current.json?lat=${round(lat)}&lon=${round(lon)}`);
  return (data?.features ?? [])
    .map((f) => {
      const level = f.properties.awareness_level.split(";")[1]?.trim() as WarningLevel | undefined;
      return {
        event: f.properties.event,
        level: level === "orange" || level === "red" ? level : ("yellow" as const),
        start: f.when?.interval?.[0] ?? null,
        end: f.when?.interval?.[1] ?? null,
      };
    })
    .sort((a, b) => ["red", "orange", "yellow"].indexOf(a.level) - ["red", "orange", "yellow"].indexOf(b.level));
}

export type Daylight = { sunrise: string | null; sunset: string | null; minutes: number | null; polar: "day" | "night" | null };

type SunResponse = { properties: { sunrise?: { time: string | null }; sunset?: { time: string | null }; solarnoon?: { visible?: boolean } } };

/** Sunrise, sunset and hours of daylight — short in a Norwegian winter, endless in summer up north. */
export async function getDaylight(lat: number, lon: number, date: string): Promise<Daylight | null> {
  "use cache";
  cacheLife("days");
  const offset = new Intl.DateTimeFormat("en", { timeZone: "Europe/Oslo", timeZoneName: "longOffset" })
    .formatToParts(new Date(`${date}T12:00:00Z`))
    .find((p) => p.type === "timeZoneName")
    ?.value.replace("GMT", "") || "+01:00";
  const data = await met<SunResponse>(`sunrise/3.0/sun?lat=${round(lat)}&lon=${round(lon)}&date=${date}&offset=${offset}`);
  if (!data) return null;
  const rise = data.properties.sunrise?.time ?? null;
  const set = data.properties.sunset?.time ?? null;
  const hm = (iso: string | null) => (iso ? iso.slice(11, 16) : null);
  if (!rise || !set) {
    return { sunrise: null, sunset: null, minutes: null, polar: data.properties.solarnoon?.visible ? "day" : "night" };
  }
  return {
    sunrise: hm(rise),
    sunset: hm(set),
    minutes: Math.round((Date.parse(set) - Date.parse(rise)) / 60_000),
    polar: null,
  };
}
