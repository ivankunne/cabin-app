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
    propertyType: z.string().nullable().optional(),
    latitude: z.number().nullable().optional(),
    longitude: z.number().nullable().optional(),
    reviewLinks: z
      .object({ google: z.string().optional(), airbnb: z.string().optional(), booking: z.string().optional() })
      .optional(),
    translation: z
      .object({ tagline: z.string().nullable(), welcomeMessage: z.string().nullable() })
      .nullable()
      .optional(),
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
      /** Only shown through a booking's own stay link (e.g. the door code). */
      stayOnly: z.boolean().optional(),
      aliases: z.array(z.string()).optional().default([]),
      image: z
        .object({
          path: z.string(),
          alt: z.string().nullable(),
          width: z.number().nullable(),
          height: z.number().nullable(),
        })
        .nullable()
        .optional(),
      translation: z.object({ title: z.string(), body: z.string() }).nullable().optional(),
    }),
  ),
  /** Things guests can request: late checkout, firewood, linen … */
  extras: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        description: z.string(),
        price: z.string().nullable(),
        translation: z.object({ title: z.string(), description: z.string() }).nullable().optional(),
      }),
    )
    .optional()
    .default([]),
  /** Present only on a stay link (one booking). */
  stay: z
    .object({
      guestName: z.string().nullable(),
      checkIn: z.string(),
      checkOut: z.string(),
      active: z.boolean(),
      upcoming: z.boolean(),
      arrivalTime: z.string().nullable().optional(),
      guestCount: z.number().nullable().optional(),
      /** The booking platform's calendar link, to suggest the right review site. */
      feedUrl: z.string().nullable().optional(),
      requests: z
        .array(
          z.object({
            id: z.string(),
            extraId: z.string().nullable(),
            title: z.string(),
            status: z.enum(["pending", "approved", "declined"]),
            createdAt: z.string(),
          }),
        )
        .optional()
        .default([]),
    })
    .optional(),
});

export type GuestGuide = z.infer<typeof guestGuideSchema>;
export type GuideItem = GuestGuide["items"][number];
export type GuideStay = NonNullable<GuestGuide["stay"]>;
export type GuideExtra = GuestGuide["extras"][number];

/** An extra as the guest reads it: translated when available. */
export function displayExtra(extra: GuideExtra, locale: string, contentLanguage: string) {
  const t = locale !== contentLanguage ? extra.translation : null;
  return t ? { title: t.title, description: t.description } : { title: extra.title, description: extra.description };
}

export function parseGuide(data: unknown): GuestGuide | null {
  if (data === null || data === undefined) return null;
  return guestGuideSchema.parse(data);
}

export const guideTags = (property: { id: string; slug: string }) => [
  `guide:${property.slug}`,
  `guide-id:${property.id}`,
];

/** What a guest reads for one item: translated when available, with its language. */
export function displayItem(item: GuideItem, locale: string, contentLanguage: string) {
  const t = locale !== contentLanguage ? item.translation : null;
  return t
    ? { title: t.title, body: t.body, lang: locale, translated: true }
    : { title: item.title, body: item.body, lang: contentLanguage, translated: false };
}

/**
 * Whether every word guests read is available in this language: all entries
 * plus the tagline and welcome message. A guide is never shown half translated.
 */
export function isCompleteIn(guide: GuestGuide, locale: string): boolean {
  const p = guide.property;
  if (locale === p.contentLanguage) return true;
  if (p.tagline && !p.translation?.tagline) return false;
  if (p.welcomeMessage && !p.translation?.welcomeMessage) return false;
  return guide.items.every((item) => item.translation) && guide.extras.every((extra) => extra.translation);
}

/** The guest's language if complete, otherwise English if complete, otherwise the original. */
export function fallbackLocale<L extends string>(requested: L, available: readonly L[], contentLanguage: L): L {
  if (available.includes(requested)) return requested;
  if (available.includes("en" as L)) return "en" as L;
  return contentLanguage;
}
