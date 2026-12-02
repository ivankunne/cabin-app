import { z } from "zod";
import { KNOWLEDGE_CATEGORIES } from "./categories";

/** Shape returned by public.get_guest_guide — validated, never trusted blindly. */
export const guestGuideSchema = z.object({
  property: z.object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    area: z.string().nullable(),
    address: z.string().nullable(),
    tagline: z.string().nullable(),
    welcomeMessage: z.string().nullable(),
    maxGuests: z.number().nullable(),
    bedrooms: z.number().nullable(),
    amenities: z.array(z.string()),
    checkInTime: z.string().nullable(),
    checkOutTime: z.string().nullable(),
    wifiNetwork: z.string().nullable(),
    wifiPassword: z.string().nullable(),
    hostName: z.string().nullable(),
    hostPhone: z.string().nullable(),
    hostEmail: z.string().nullable(),
    contentLanguage: z.string(),
    status: z.string(),
    updatedAt: z.string(),
  }),
  photos: z.array(
    z.object({
      id: z.string(),
      path: z.string(),
      alt: z.string().nullable(),
      width: z.number().nullable(),
      height: z.number().nullable(),
    }),
  ),
  items: z.array(
    z.object({
      id: z.string(),
      category: z.enum(KNOWLEDGE_CATEGORIES),
      title: z.string(),
      body: z.string(),
      details: z.record(z.string(), z.unknown()),
      featured: z.boolean(),
    }),
  ),
});

export type GuestGuide = z.infer<typeof guestGuideSchema>;
export type GuideItem = GuestGuide["items"][number];

export function parseGuide(data: unknown): GuestGuide | null {
  if (data === null || data === undefined) return null;
  return guestGuideSchema.parse(data);
}

export const guideTags = (property: { id: string; slug: string }) => [
  `guide:${property.slug}`,
  `guide-id:${property.id}`,
];
