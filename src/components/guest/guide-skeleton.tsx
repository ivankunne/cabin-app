import { Skeleton } from "@/components/ui/skeleton";

export function GuideSkeleton() {
  return (
    <div className="mx-auto max-w-(--container-guide) px-5 pt-16" aria-busy="true" aria-label="Laster guiden / Loading guide">
      <Skeleton className="aspect-[4/3] w-full rounded-xl" />
      <Skeleton className="mt-8 h-4 w-24" />
      <Skeleton className="mt-3 h-14 w-3/4" />
      <div className="mt-12 grid grid-cols-2 gap-3">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="col-span-2 h-28" />
      </div>
    </div>
  );
}
