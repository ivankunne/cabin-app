import { z } from "zod";
import { AMENITY_KEYS } from "@/lib/domain/amenities";
import { PROPERTY_TYPES } from "@/lib/domain/property-types";
import { optionalInt, optionalText, optionalTime, requiredText } from "./common";

export const createPropertySchema = z.object({
  name: requiredText(120, "Gi stedet et navn"),
  area: optionalText(120),
});

const httpsUrl = optionalText(500).refine(
  (v) => v === null || /^https:\/\/\S+$/i.test(v),
  "Lenken må starte med https://",
);

export const propertyDetailsSchema = z.object({
  name: requiredText(120, "Gi stedet et navn"),
  area: optionalText(120),
  address: optionalText(300),
  tagline: optionalText(160),
  welcomeMessage: optionalText(2000),
  maxGuests: optionalInt(1, 99),
  bedrooms: optionalInt(0, 50),
  amenities: z.array(z.enum(AMENITY_KEYS)).max(AMENITY_KEYS.length).default([]),
  checkInTime: optionalTime,
  checkOutTime: optionalTime,
  wifiNetwork: optionalText(64),
  wifiPassword: optionalText(128),
  hostName: optionalText(120),
  hostPhone: optionalText(40).refine(
    (v) => v === null || /^[+\d][\d\s()-]{4,}$/.test(v),
    "Ugyldig telefonnummer",
  ),
  hostEmail: optionalText(200).refine(
    (v) => v === null || z.email().safeParse(v).success,
    "Ugyldig e-postadresse",
  ),
  contentLanguage: z.enum(["nb", "en"]).default("nb"),
  reviewUrlGoogle: httpsUrl,
  reviewUrlAirbnb: httpsUrl,
  reviewUrlBooking: httpsUrl,
  propertyType: z
    .union([z.enum(PROPERTY_TYPES), z.literal("")])
    .optional()
    .transform((v) => (v ? v : null)),
});

export type PropertyDetailsInput = z.input<typeof propertyDetailsSchema>;
export type PropertyDetails = z.output<typeof propertyDetailsSchema>;
