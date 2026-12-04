import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { LogoMark } from "@/components/brand/logo";
import { MobileNav } from "@/components/app-shell/mobile-nav";
import { NotificationBell } from "@/components/app-shell/notification-bell";
import { SidebarContent } from "@/components/app-shell/sidebar";

export const metadata: Metadata = {
  title: { default: "I dag", template: `%s · ${brand.name}` },
  robots: { index: false, follow: false },
  // Host app only: installing it from a phone opens the host app, and enables push on iPhone.
  manifest: "/app.webmanifest",
  appleWebApp: { capable: true, title: "Hostwell", statusBarStyle: "default" },
};

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[var(--sidebar-width)_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only z-(--z-toast) rounded-md bg-fg px-3 py-2 text-fg-inverse focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Hopp til innhold
      </a>
      <aside className="sticky top-0 hidden h-dvh border-r border-border-subtle bg-surface-sunken lg:block">
        <SidebarContent />
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-(--z-header) flex h-(--header-height) items-center justify-between border-b border-border-subtle bg-bg/95 px-4 lg:hidden">
          <Link href="/app" aria-label="I dag" className="rounded-sm">
            <LogoMark />
          </Link>
          <div className="flex items-center gap-1">
            <NotificationBell compact />
            <MobileNav>
              <SidebarContent />
            </MobileNav>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-(--container-app) px-(--space-gutter) py-8 lg:py-12">
          {children}
        </main>
      </div>
    </div>
  );
}
