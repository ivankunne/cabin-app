import { Check, ChevronsUpDown, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/lib/actions/auth";
import { requireMembership } from "@/lib/auth/dal";
import { switchOrganization } from "@/lib/actions/team";
import { listMyOrganizations } from "@/lib/data/team";

export async function AccountMenu() {
  const [{ user, organizationName }, organizations] = await Promise.all([requireMembership(), listMyOrganizations()]);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-auto w-full justify-between px-2.5 py-2 text-left">
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-fg">{organizationName}</span>
            <span className="block truncate text-xs text-fg-subtle">{user.email}</span>
          </span>
          <ChevronsUpDown className="text-fg-subtle" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-56">
        <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {organizations.length > 1 && (
          <>
            <DropdownMenuLabel className="text-xs font-normal text-fg-subtle">Bytt vertskap</DropdownMenuLabel>
            {organizations.map((org) => (
              <form key={org.id} action={switchOrganization.bind(null, org.id)}>
                <DropdownMenuItem asChild>
                  <button type="submit" className="w-full" aria-current={org.active ? "true" : undefined}>
                    {org.active ? <Check aria-hidden="true" /> : <span className="size-4" aria-hidden="true" />}
                    <span className="truncate">{org.name}</span>
                  </button>
                </DropdownMenuItem>
              </form>
            ))}
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem asChild>
          <Link href="/app/account">
            <UserRound aria-hidden="true" /> Konto og vertskap
          </Link>
        </DropdownMenuItem>
        <form action={signOut}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full">
              <LogOut aria-hidden="true" /> Logg ut
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
