"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

/**
 * Mobile menu: the server-rendered sidebar inside a sheet. The sheet is tied
 * to the path it was opened on, so navigating closes it automatically.
 */
export function MobileNav({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <Button variant="ghost" size="icon" aria-label="Åpne meny" disabled>
          <Menu />
        </Button>
      }
    >
      <MobileNavSheet>{children}</MobileNavSheet>
    </Suspense>
  );
}

function MobileNavSheet({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  return (
    <Sheet open={openOn === pathname} onOpenChange={(open) => setOpenOn(open ? pathname : null)}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Åpne meny">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-(--sidebar-width) max-w-[85vw] bg-surface-sunken p-0">
        <SheetTitle className="sr-only">Meny</SheetTitle>
        {children}
      </SheetContent>
    </Sheet>
  );
}
