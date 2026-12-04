import type { Metadata } from "next";
import { isPropertyType } from "@/lib/domain/property-types";
import { Suspense } from "react";
import { DangerZone } from "@/components/properties/danger-zone";
import { type DetailsValues, DetailsForm } from "@/components/properties/details-form";
import { PhotoManager } from "@/components/properties/photo-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { requireMembership } from "@/lib/auth/dal";
import { isAmenity } from "@/lib/domain/amenities";
import { getPhotos, getProperty } from "@/lib/data/properties";

export const metadata: Metadata = { title: "Detaljer" };

export default function DetailsPage({ params }: PageProps<"/app/properties/[propertyId]/details">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem]" />}>
      <Details params={params} />
    </Suspense>
  );
}

async function Details({ params }: Pick<PageProps<"/app/properties/[propertyId]/details">, "params">) {
  const { propertyId } = await params;
  const [membership, property, photos] = await Promise.all([
    requireMembership(),
    getProperty(propertyId),
    getPhotos(propertyId),
  ]);

  const initial: DetailsValues = {
    name: property.name,
    area: property.area ?? "",
    address: property.address ?? "",
    tagline: property.tagline ?? "",
    welcomeMessage: property.welcome_message ?? "",
    maxGuests: property.max_guests?.toString() ?? "",
    bedrooms: property.bedrooms?.toString() ?? "",
    amenities: property.amenities.filter(isAmenity),
    checkInTime: property.check_in_time?.slice(0, 5) ?? "",
    checkOutTime: property.check_out_time?.slice(0, 5) ?? "",
    wifiNetwork: property.wifi_network ?? "",
    wifiPassword: property.wifi_password ?? "",
    hostName: property.host_name ?? "",
    hostPhone: property.host_phone ?? "",
    hostEmail: property.host_email ?? "",
    contentLanguage: property.content_language === "en" ? "en" : "nb",
    propertyType: isPropertyType(property.property_type) ? property.property_type : "",
    reviewUrlGoogle: property.review_url_google ?? "",
    reviewUrlAirbnb: property.review_url_airbnb ?? "",
    reviewUrlBooking: property.review_url_booking ?? "",
  };
  const location =
    property.latitude !== null && property.longitude !== null
      ? { latitude: property.latitude, longitude: property.longitude }
      : null;

  return (
    <div className="grid gap-12">
      <h1 className="sr-only">Detaljer og bilder for {property.name}</h1>
      <section id="photos" className="grid scroll-mt-24 gap-6 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10">
        <div>
          <h2 className="font-medium text-fg">Bilder</h2>
          <p className="mt-1 text-sm text-fg-subtle">Det første bildet vises øverst i guiden.</p>
        </div>
        <div className="max-w-2xl">
          <PhotoManager organizationId={membership.organizationId} propertyId={property.id} photos={photos} />
        </div>
      </section>
      <DetailsForm propertyId={property.id} initial={initial} location={location} />
      {membership.role !== "member" && (
        <div className="max-w-2xl md:ml-[calc(14rem+2.5rem)]">
          <DangerZone propertyId={property.id} propertyName={property.name} />
        </div>
      )}
    </div>
  );
}
