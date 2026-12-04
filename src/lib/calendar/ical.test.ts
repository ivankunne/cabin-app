import { describe, expect, it } from "vitest";
import { isAllowedCalendarUrl, isBooking, parseDate, parseICal } from "./ical";

const AIRBNB = `BEGIN:VCALENDAR\r
PRODID;X-RICAL-TZSOURCE=TZINFO:-//Airbnb Inc//Hosting Calendar 0.8.8//EN\r
VERSION:2.0\r
BEGIN:VEVENT\r
DTEND;VALUE=DATE:20261214\r
DTSTART;VALUE=DATE:20261211\r
UID:1418fb94e984-abc123@airbnb.com\r
DESCRIPTION:Reservation URL: https://www.airbnb.com/hosting/reservations/de\r
 tails/HMABCDEF\\nPhone Number (Last 4 Digits): 1234\r
SUMMARY:Reserved\r
END:VEVENT\r
BEGIN:VEVENT\r
DTEND;VALUE=DATE:20261220\r
DTSTART;VALUE=DATE:20261218\r
UID:7f2b-block@airbnb.com\r
SUMMARY:Airbnb (Not available)\r
END:VEVENT\r
END:VCALENDAR\r
`;

describe("parseICal", () => {
  it("reads Airbnb exports, including folded lines", () => {
    const events = parseICal(AIRBNB);
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({ uid: "1418fb94e984-abc123@airbnb.com", start: "2026-12-11", end: "2026-12-14", summary: "Reserved" });
    expect(events[0].description).toContain("details/HMABCDEF");
    expect(events[0].description).toContain("\nPhone Number");
  });

  it("separates bookings from blocked dates", () => {
    const [reserved, blocked] = parseICal(AIRBNB);
    expect(isBooking(reserved)).toBe(true);
    expect(isBooking(blocked)).toBe(false);
    expect(isBooking({ uid: "x", start: "2026-01-01", end: "2026-01-03", summary: "CLOSED - Not available", description: "" })).toBe(true);
  });

  it("converts UTC times to Norwegian dates", () => {
    expect(parseDate("20261205T230000Z")).toBe("2026-12-06");
    expect(parseDate("20261205T120000")).toBe("2026-12-05");
    expect(parseDate("garbage")).toBeNull();
  });

  it("ignores events without a UID or start date", () => {
    expect(parseICal("BEGIN:VEVENT\nSUMMARY:x\nEND:VEVENT")).toEqual([]);
  });
});

describe("isAllowedCalendarUrl", () => {
  it.each([
    ["https://www.airbnb.no/calendar/ical/123.ics?s=abc", true],
    ["https://admin.booking.com/hotel/hoteladmin/ical.html?t=abc", true],
    ["https://calendar.google.com/calendar/ical/x/basic.ics", true],
    ["http://www.airbnb.com/calendar/ical/1.ics", false],
    ["https://evil.example.com/airbnb.com.ics", false],
    ["https://airbnb.com.evil.net/x.ics", false],
    ["https://169.254.169.254/latest/meta-data", false],
    ["not a url", false],
  ])("%s → %s", (url, ok) => {
    expect(isAllowedCalendarUrl(url)).toBe(ok);
  });
});

describe("relevantBookings", () => {
  it("keeps current and upcoming stays, drops past ones and blocks", async () => {
    const { relevantBookings } = await import("./sync");
    const ev = (uid: string, start: string, end: string, summary = "Reserved") => ({ uid, start, end, summary, description: "" });
    const kept = relevantBookings(
      [
        ev("past", "2026-11-01", "2026-11-05"),
        ev("now", "2026-12-02", "2026-12-06"),
        ev("left-yesterday", "2026-11-30", "2026-12-03"),
        ev("soon", "2026-12-20", "2026-12-27"),
        ev("block", "2026-12-10", "2026-12-12", "Airbnb (Not available)"),
        ev("far", "2028-06-01", "2028-06-05"),
      ],
      "2026-12-04",
    ).map((e) => e.uid);
    expect(kept).toEqual(["now", "left-yesterday", "soon"]);
  });
});

describe("detectPlatform", () => {
  it("recognises the platform from the link", async () => {
    const { detectPlatform } = await import("./platforms");
    expect(detectPlatform("https://www.airbnb.no/calendar/ical/1.ics?s=x")).toBe("airbnb");
    expect(detectPlatform("https://admin.booking.com/hotel/hoteladmin/ical.html?t=x")).toBe("booking");
    expect(detectPlatform("https://www.vrbo.com/icalendar/abc.ics")).toBe("vrbo");
    expect(detectPlatform("https://calendar.google.com/calendar/ical/x/basic.ics")).toBe("google");
    expect(detectPlatform("https://app.smoobu.com/ical/1.ics")).toBe("other");
    expect(detectPlatform("not a link")).toBeNull();
  });
});
