import {
  ArrowUpRight,
  Cloud,
  CloudFog,
  CloudHail,
  CloudLightning,
  CloudRain,
  CloudSun,
  Moon,
  Snowflake,
  Sun,
  Sunrise,
  Sunset,
  TriangleAlert,
  Wind,
} from "lucide-react";
import { connection } from "next/server";
import { getDaylight, getForecast, getWarnings, type WeatherKind } from "@/lib/conditions/met";
import { conditionsDictionary } from "@/lib/i18n/conditions-dictionary";
import type { GuestLocale } from "@/lib/i18n/guest-locale";
import { cn } from "@/lib/utils";

const ICONS: Record<WeatherKind, typeof Sun> = {
  clear: Sun,
  partly: CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  rain: CloudRain,
  sleet: CloudHail,
  snow: Snowflake,
  thunder: CloudLightning,
};

const WARNING_TONE = {
  yellow: "border-warning-border bg-warning-soft text-warning",
  orange: "border-accent/40 bg-accent-soft text-accent",
  red: "border-danger/40 bg-danger-soft text-danger",
} as const;

const intlLocale = (l: GuestLocale) => (l === "nb" ? "nb-NO" : l);

/**
 * Weather, official warnings and daylight for the place, from MET Norway.
 * Streams in after the guide; if MET doesn't answer, it simply isn't shown.
 */
export async function LocalConditions({
  latitude,
  longitude,
  locale,
}: {
  latitude: number;
  longitude: number;
  locale: GuestLocale;
}) {
  await connection();
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Oslo" });
  const [forecast, warnings, daylight] = await Promise.all([
    getForecast(latitude, longitude),
    getWarnings(latitude, longitude),
    getDaylight(latitude, longitude, today),
  ]);
  if (!forecast && !daylight && warnings.length === 0) return null;

  const t = conditionsDictionary(locale);
  const weekday = new Intl.DateTimeFormat(intlLocale(locale), { weekday: "short", timeZone: "UTC" });
  const until = new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Oslo",
  });
  const yr =
    locale === "nb"
      ? `https://www.yr.no/nb/v%C3%A6rvarsel/daglig-tabell/${latitude.toFixed(3)},${longitude.toFixed(3)}`
      : `https://www.yr.no/en/forecast/daily-table/${latitude.toFixed(3)},${longitude.toFixed(3)}`;
  const NowIcon = forecast ? (forecast.now.kind === "clear" && forecast.now.night ? Moon : ICONS[forecast.now.kind]) : null;

  return (
    <section aria-labelledby="conditions" className="mt-12">
      <h2 id="conditions" className="eyebrow">
        {t.title}
      </h2>

      {warnings.slice(0, 2).map((w, i) => (
        <p
          key={`${w.event}-${i}`}
          role="note"
          className={cn("mt-4 flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm font-medium", WARNING_TONE[w.level])}
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            {t.warning(w.level, t.events[w.event] ?? t.fallbackEvent)}
            {w.end && <span className="font-normal"> · {t.until(until.format(new Date(w.end)))}</span>}
          </span>
        </p>
      ))}

      {forecast && NowIcon && (
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-border bg-surface p-3 sm:grid-cols-4">
          <div className="col-span-3 flex items-center gap-3 border-b border-border-subtle pb-3 sm:col-span-1 sm:block sm:border-r sm:border-b-0 sm:pr-3 sm:pb-0">
            <p className="text-xs text-fg-subtle">{t.now}</p>
            <div className="flex items-center gap-2">
              <NowIcon className="size-7 text-brand" aria-hidden="true" />
              <span className="font-display-tight text-3xl text-fg">{forecast.now.temp}°</span>
            </div>
            <p className="text-sm text-fg-muted">
              {t.kinds[forecast.now.kind]}
              <span className="inline-flex items-center gap-1 text-fg-subtle sm:flex">
                <Wind className="ml-2 size-3.5 sm:ml-0" aria-hidden="true" /> {t.wind(forecast.now.wind)}
              </span>
            </p>
          </div>
          {forecast.days.slice(1, 4).map((day) => {
            const Icon = ICONS[day.kind];
            return (
              <div key={day.date} className="flex flex-col items-center gap-1 text-center">
                <p className="text-xs text-fg-subtle capitalize">{weekday.format(new Date(`${day.date}T12:00:00Z`))}</p>
                <Icon className="size-6 text-fg-muted" aria-hidden="true" />
                <span className="sr-only">{t.kinds[day.kind]}</span>
                <p className="text-sm">
                  <span className="font-medium text-fg">{day.max}°</span> <span className="text-fg-subtle">{day.min}°</span>
                </p>
              </div>
            );
          })}
        </div>
      )}

      {daylight && (
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 rounded-lg bg-surface-sunken px-4 py-3 text-sm text-fg-muted">
          {daylight.polar ? (
            <span>{daylight.polar === "day" ? t.polarDay : t.polarNight}</span>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <Sunrise className="size-4 text-accent-decor" aria-hidden="true" /> {t.sunrise} {daylight.sunrise}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sunset className="size-4 text-accent-decor" aria-hidden="true" /> {t.sunset} {daylight.sunset}
              </span>
              {daylight.minutes !== null && (
                <span>{t.daylight(Math.floor(daylight.minutes / 60), daylight.minutes % 60)}</span>
              )}
            </>
          )}
        </div>
      )}

      <p className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-fg-subtle">
        <span>{t.source}</span>
        <a href={yr} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand underline-offset-4 hover:underline">
          {t.seeOnYr} <ArrowUpRight className="size-3" aria-hidden="true" />
        </a>
      </p>
    </section>
  );
}
