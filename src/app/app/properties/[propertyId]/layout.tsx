import { Eye } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PropertyTabs } from "@/components/properties/property-tabs";
import { StatusBadge } from "@/components/properties/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EMPTY_COUNTS, getPlaceCounts } from "@/lib/data/activity";
import { getProperty, listProperties } from "@/lib/data/properties";

export default function PropertyLayout({ children, params }: LayoutProps<"/app/properties/[propertyId]">) {
  return (
    <div className="grid gap-8">
      <Suspense fallback={<HeaderSkeleton />}>
        <PropertyHeader params={params} />
      </Suspense>
      {children}
    </div>
  );
}

async function PropertyHeader({ params }: Pick<LayoutProps<"/app/properties/[propertyId]">, "params">) {
  const { propertyId } = await params;
  const [property, counts, properties] = await Promise.all([getProperty(propertyId), getPlaceCounts(), listProperties()]);
  const badges = {
    ...(counts[property.id] ?? EMPTY_COUNTS),
    suggestions: properties.find((p) => p.id === property.id)?.pendingSuggestions ?? 0,
  };
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <StatusBadge status={property.status} />
            {property.area && <span className="text-sm text-fg-subtle">{property.area}</span>}
          </div>
          <p className="font-display-tight mt-2 truncate text-3xl text-fg">
            {property.name}
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href={`/preview/${property.id}`}>
            <Eye aria-hidden="true" /> Se guiden som gjest
          </Link>
        </Button>
      </div>
      <PropertyTabs propertyId={property.id} badges={badges} />
    </div>
  );
}

function HeaderSkeleton() {
  return (
    <div className="grid gap-6" aria-hidden="true">
      <Skeleton className="h-14 w-72" />
      <Skeleton className="h-10" />
    </div>
  );
}
