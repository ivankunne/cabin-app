"use server";

import { refresh, revalidateTag, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { requireMembership } from "@/lib/auth/dal";
import { guideTags } from "@/lib/domain/guide";
import { guideSlug } from "@/lib/domain/slug";
import { PHOTO_BUCKET } from "@/lib/storage";
import type { TablesUpdate } from "@/lib/supabase/database.types";
import { geocodeNorway } from "@/lib/conditions/geocode";
import { createAdminClient } from "@/lib/supabase/admin";
import { translationEnabled } from "@/lib/translation/deepl";
import { translateGuide } from "@/lib/translation/guide";
import { syncPropertyTranslation } from "@/lib/translation/service";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, fieldErrors, uuid } from "@/lib/validation/common";
import { createPropertySchema, propertyDetailsSchema } from "@/lib/validation/property";

const GENERIC_ERROR = "Noe gikk galt. Prøv igjen om litt.";

function invalidateGuide(property: { id: string; slug: string }) {
  for (const tag of guideTags(property)) updateTag(tag);
}

export async function createProperty(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const { organizationId, user } = await requireMembership();
  const parsed = createPropertySchema.safeParse({
    name: formData.get("name"),
    area: formData.get("area"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Sjekk feltene under.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  let createdId: string | null = null;
  // Retry on the (unlikely) slug collision.
  for (let attempt = 0; attempt < 3 && !createdId; attempt++) {
    const { data, error } = await supabase
      .from("properties")
      .insert({
        organization_id: organizationId,
        name: parsed.data.name,
        area: parsed.data.area,
        slug: guideSlug(parsed.data.name),
        created_by: user.id,
        host_email: user.email,
      })
      .select("id")
      .single();
    if (data) createdId = data.id;
    else if (error?.code !== "23505") {
      console.error("createProperty failed", error);
      return { ok: false, message: GENERIC_ERROR };
    }
  }
  if (!createdId) return { ok: false, message: GENERIC_ERROR };

  redirect(`/app/properties/${createdId}/setup`);
}

export async function updatePropertyDetails(
  propertyId: string,
  input: unknown,
): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(propertyId).success) return { ok: false, message: GENERIC_ERROR };
  const parsed = propertyDetailsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Sjekk feltene som er markert.", fieldErrors: fieldErrors(parsed.error) };
  }
  const v = parsed.data;

  const supabase = await createClient();
  // Find the place on the map (for weather and daylight) when the address changes.
  const { data: before } = await supabase
    .from("properties")
    .select("address, area, latitude")
    .eq("id", propertyId)
    .maybeSingle();
  const moved = !before || before.address !== v.address || before.area !== v.area || before.latitude === null;
  const point = moved ? await geocodeNorway(v.address, v.area) : undefined;

  const { data, error } = await supabase
    .from("properties")
    .update({
      ...(point !== undefined && { latitude: point?.latitude ?? null, longitude: point?.longitude ?? null }),
      review_url_google: v.reviewUrlGoogle,
      review_url_airbnb: v.reviewUrlAirbnb,
      review_url_booking: v.reviewUrlBooking,
      name: v.name,
      area: v.area,
      address: v.address,
      tagline: v.tagline,
      welcome_message: v.welcomeMessage,
      max_guests: v.maxGuests,
      bedrooms: v.bedrooms,
      amenities: v.amenities,
      check_in_time: v.checkInTime,
      check_out_time: v.checkOutTime,
      wifi_network: v.wifiNetwork,
      wifi_password: v.wifiPassword,
      host_name: v.hostName,
      host_phone: v.hostPhone,
      host_email: v.hostEmail,
      content_language: v.contentLanguage,
      property_type: v.propertyType,
    })
    .eq("id", propertyId)
    .select("id, slug, tagline, welcome_message, content_language")
    .maybeSingle();

  if (error || !data) {
    console.error("updatePropertyDetails failed", error);
    return { ok: false, message: GENERIC_ERROR };
  }
  await syncPropertyTranslation(supabase, data);
  invalidateGuide(data);
  refresh();
  return { ok: true };
}

export async function setPropertyPublished(
  propertyId: string,
  published: boolean,
): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(propertyId).success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .update(
      published
        ? { status: "published", published_at: new Date().toISOString() }
        : { status: "draft" },
    )
    .eq("id", propertyId)
    .select("id, slug")
    .maybeSingle();
  if (error || !data) {
    console.error("setPropertyPublished failed", error);
    return { ok: false, message: GENERIC_ERROR };
  }
  invalidateGuide(data);
  if (published && translationEnabled()) {
    // Translate anything still missing right after publishing, without making the host wait.
    after(async () => {
      const result = await translateGuide(createAdminClient(), data.id);
      if (result.translated > 0) for (const tag of guideTags(data)) revalidateTag(tag, { expire: 0 });
    });
  }
  refresh();
  return { ok: true };
}

export async function deleteProperty(propertyId: string): Promise<ActionResult> {
  const { role } = await requireMembership();
  if (role === "member") {
    return { ok: false, message: "Bare eiere og administratorer kan slette steder." };
  }
  if (!uuid.safeParse(propertyId).success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();

  const { data: property } = await supabase
    .from("properties")
    .select("id, slug, organization_id")
    .eq("id", propertyId)
    .maybeSingle();
  if (!property) return { ok: false, message: "Fant ikke stedet." };

  // Remove photo files first; rows cascade with the property.
  const { data: photos } = await supabase
    .from("property_photos")
    .select("storage_path")
    .eq("property_id", propertyId);
  if (photos?.length) {
    await supabase.storage.from(PHOTO_BUCKET).remove(photos.map((p) => p.storage_path));
  }

  const { error } = await supabase.from("properties").delete().eq("id", propertyId);
  if (error) {
    console.error("deleteProperty failed", error);
    return { ok: false, message: GENERIC_ERROR };
  }
  invalidateGuide(property);
  redirect("/app");
}

// ─── Photos ──────────────────────────────────────────────────────────────

const registerPhotoSchema = z.object({
  propertyId: uuid,
  storagePath: z.string().max(300),
  width: z.number().int().positive().max(20000),
  height: z.number().int().positive().max(20000),
});

/** Records a photo the browser has already uploaded to storage (RLS-checked). */
export async function registerPhoto(input: z.input<typeof registerPhotoSchema>): Promise<ActionResult> {
  const { organizationId } = await requireMembership();
  const parsed = registerPhotoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: GENERIC_ERROR };
  const { propertyId, storagePath, width, height } = parsed.data;

  // The path must live under this org + property; storage RLS enforced the
  // org on upload, this keeps rows and files consistent.
  if (!storagePath.startsWith(`${organizationId}/${propertyId}/`)) {
    return { ok: false, message: GENERIC_ERROR };
  }

  const supabase = await createClient();
  const { count } = await supabase
    .from("property_photos")
    .select("id", { count: "exact", head: true })
    .eq("property_id", propertyId);
  if ((count ?? 0) >= 12) {
    await supabase.storage.from(PHOTO_BUCKET).remove([storagePath]);
    return { ok: false, message: "Du kan ha opptil 12 bilder per sted." };
  }

  const { data: property } = await supabase
    .from("properties")
    .select("id, slug")
    .eq("id", propertyId)
    .maybeSingle();
  const { error } = await supabase.from("property_photos").insert({
    property_id: propertyId,
    storage_path: storagePath,
    width,
    height,
    position: count ?? 0,
  });
  if (error || !property) {
    console.error("registerPhoto failed", error);
    await supabase.storage.from(PHOTO_BUCKET).remove([storagePath]);
    return { ok: false, message: GENERIC_ERROR };
  }
  invalidateGuide(property);
  refresh();
  return { ok: true };
}

export async function updatePhotoAlt(photoId: string, alt: string): Promise<ActionResult> {
  await requireMembership();
  const parsed = z.object({ photoId: uuid, alt: z.string().trim().max(300) }).safeParse({ photoId, alt });
  if (!parsed.success) return { ok: false, message: "Bildeteksten kan være maks 300 tegn." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("property_photos")
    .update({ alt: parsed.data.alt || null })
    .eq("id", photoId)
    .select("property_id, properties(id, slug)")
    .maybeSingle();
  if (error || !data?.properties) return { ok: false, message: GENERIC_ERROR };
  invalidateGuide(data.properties);
  refresh();
  return { ok: true };
}

export async function deletePhoto(photoId: string): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(photoId).success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { data: photo } = await supabase
    .from("property_photos")
    .select("id, storage_path, properties(id, slug)")
    .eq("id", photoId)
    .maybeSingle();
  if (!photo?.properties) return { ok: false, message: "Fant ikke bildet." };

  const { error } = await supabase.from("property_photos").delete().eq("id", photoId);
  if (error) return { ok: false, message: GENERIC_ERROR };
  await supabase.storage.from(PHOTO_BUCKET).remove([photo.storage_path]);
  invalidateGuide(photo.properties);
  refresh();
  return { ok: true };
}

export async function movePhotoToFront(photoId: string): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(photoId).success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { data: photo } = await supabase
    .from("property_photos")
    .select("id, property_id, properties(id, slug)")
    .eq("id", photoId)
    .maybeSingle();
  if (!photo?.properties) return { ok: false, message: "Fant ikke bildet." };

  const { data: all } = await supabase
    .from("property_photos")
    .select("id")
    .eq("property_id", photo.property_id)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  const ordered = [photoId, ...(all ?? []).map((p) => p.id).filter((id) => id !== photoId)];
  const results = await Promise.all(
    ordered.map((id, position) => supabase.from("property_photos").update({ position }).eq("id", id)),
  );
  if (results.some((r) => r.error)) return { ok: false, message: GENERIC_ERROR };
  invalidateGuide(photo.properties);
  refresh();
  return { ok: true };
}

// ─── Facts found by the onboarding assistant ─────────────────────────────

const factsSchema = propertyDetailsSchema
  .pick({
    wifiNetwork: true,
    wifiPassword: true,
    checkInTime: true,
    checkOutTime: true,
    hostPhone: true,
    hostEmail: true,
    maxGuests: true,
    address: true,
  })
  .partial();

/** Applies only the facts the host ticked in the review step. */
export async function applyExtractedFacts(propertyId: string, input: unknown): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(propertyId).success) return { ok: false, message: GENERIC_ERROR };
  const parsed = factsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Noen av verdiene har feil format. Rett dem under Detaljer." };
  }
  const v = parsed.data;
  const update: TablesUpdate<"properties"> = {
    ...(v.wifiNetwork && { wifi_network: v.wifiNetwork }),
    ...(v.wifiPassword && { wifi_password: v.wifiPassword }),
    ...(v.checkInTime && { check_in_time: v.checkInTime }),
    ...(v.checkOutTime && { check_out_time: v.checkOutTime }),
    ...(v.hostPhone && { host_phone: v.hostPhone }),
    ...(v.hostEmail && { host_email: v.hostEmail }),
    ...(v.maxGuests && { max_guests: v.maxGuests }),
    ...(v.address && { address: v.address }),
  };
  if (Object.keys(update).length === 0) return { ok: true };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .update(update)
    .eq("id", propertyId)
    .select("id, slug")
    .maybeSingle();
  if (error || !data) {
    console.error("applyExtractedFacts failed", error);
    return { ok: false, message: GENERIC_ERROR };
  }
  invalidateGuide(data);
  refresh();
  return { ok: true };
}
