import { z } from "zod";

/** Shape returned by public.get_cleaner_view. */
export const cleanerViewSchema = z.object({
  property: z.object({ id: z.string(), name: z.string(), area: z.string().nullable(), address: z.string().nullable() }),
  notes: z.array(z.object({ id: z.string(), title: z.string(), body: z.string() })),
  changeovers: z.array(
    z.object({
      checkOut: z.string(),
      nextCheckIn: z.string().nullable(),
      nextArrivalTime: z.string().nullable().optional(),
      nextGuests: z.number().nullable().optional(),
    }),
  ),
});
export type CleanerView = z.infer<typeof cleanerViewSchema>;

export const REPORT_KINDS = ["done", "issue", "restock", "note"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

export const cleanerReportSchema = z.object({
  kind: z.enum(REPORT_KINDS),
  message: z.string().trim().max(2000).optional().default(""),
  reporterName: z.string().trim().max(120).optional().default(""),
  photoPath: z.string().max(300).optional(),
});

export const CLEANER_TOKEN = /^[a-f0-9]{32}$/;
