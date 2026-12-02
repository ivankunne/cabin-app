const relative = new Intl.RelativeTimeFormat("nb", { numeric: "auto" });
const dateFormat = new Intl.DateTimeFormat("nb", { day: "numeric", month: "short", year: "numeric" });

/** "for 3 timer siden", "i går" … */
export function timeAgo(iso: string, now: number = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return "akkurat nå";
  if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), "hour");
  if (abs < 86400 * 7) return relative.format(Math.round(seconds / 86400), "day");
  return dateFormat.format(new Date(iso));
}

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}
