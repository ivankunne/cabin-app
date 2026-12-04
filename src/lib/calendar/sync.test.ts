import { describe, expect, it } from "vitest";
import { overlaps, planSync } from "./sync";

const ev = (uid: string, start: string, end: string, summary = "Reserved") => ({ uid, start, end, summary, description: "" });
const today = "2026-12-04";

describe("overlaps", () => {
  it("counts shared nights, not touching check-in/check-out days", () => {
    expect(overlaps({ start: "2026-12-10", end: "2026-12-14" }, { start: "2026-12-12", end: "2026-12-16" })).toBe(true);
    // Changeover day: one leaves, the next arrives — not an overlap.
    expect(overlaps({ start: "2026-12-10", end: "2026-12-14" }, { start: "2026-12-14", end: "2026-12-16" })).toBe(false);
  });
});

describe("planSync", () => {
  it("skips Booking.com's copy of an Airbnb stay", () => {
    const airbnbStay = { start: "2026-12-10", end: "2026-12-14" };
    const plan = planSync({
      bookings: [ev("bk-1", "2026-12-10", "2026-12-14", "CLOSED - Not available"), ev("bk-2", "2026-12-20", "2026-12-23")],
      existing: [],
      elsewhere: [airbnbStay],
      today,
    });
    expect(plan.duplicates.map((b) => b.uid)).toEqual(["bk-1"]);
    expect(plan.changed.map((b) => b.uid)).toEqual(["bk-2"]);
    expect(plan.added).toBe(1);
  });

  it("also skips a merged block covering two back-to-back stays", () => {
    const plan = planSync({
      bookings: [ev("bk-merged", "2026-12-10", "2026-12-17", "CLOSED - Not available")],
      existing: [],
      elsewhere: [
        { start: "2026-12-10", end: "2026-12-14" },
        { start: "2026-12-14", end: "2026-12-17" },
      ],
      today,
    });
    expect(plan.duplicates).toHaveLength(1);
    expect(plan.added).toBe(0);
  });

  it("keeps updating stays it already imported, even if they overlap something", () => {
    const plan = planSync({
      bookings: [ev("a-1", "2026-12-10", "2026-12-15")],
      existing: [{ id: "s1", external_uid: "a-1", check_in: "2026-12-10", check_out: "2026-12-14" }],
      elsewhere: [{ start: "2026-12-11", end: "2026-12-12" }],
      today,
    });
    expect(plan.duplicates).toHaveLength(0);
    expect(plan.changed.map((b) => b.uid)).toEqual(["a-1"]);
    expect(plan.added).toBe(0);
  });

  it("removes future stays that disappeared (cancelled), but never past ones", () => {
    const plan = planSync({
      bookings: [],
      existing: [
        { id: "future", external_uid: "x", check_in: "2026-12-20", check_out: "2026-12-22" },
        { id: "ongoing", external_uid: "y", check_in: "2026-12-02", check_out: "2026-12-05" },
      ],
      elsewhere: [],
      today,
    });
    expect(plan.cancelled.map((s) => s.id)).toEqual(["future"]);
  });
});
