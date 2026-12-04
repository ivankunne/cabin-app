import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TeamManager } from "@/components/team/team-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { getTeam } from "@/lib/data/team";
import { siteUrl } from "@/lib/env";

export const metadata: Metadata = { title: "Team" };

export default function TeamPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Team />
    </Suspense>
  );
}

async function Team() {
  const { membership, team, invites } = await getTeam();
  return (
    <div className="grid gap-10">
      <PageHeader
        title="Team"
        description={`Alle i ${membership.organizationName} ser de samme stedene, bookingene og varslene – og får varsler når noe skjer.`}
      />
      <TeamManager team={team} invites={invites} canManage={membership.role !== "member"} siteUrl={siteUrl()} />
    </div>
  );
}
