import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { GuidePreviewIllustration } from "@/components/auth/guide-preview-illustration";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-(--space-gutter) py-8">
        <Link href="/" className="self-start rounded-sm" aria-label="Til forsiden">
          <Logo />
        </Link>
        <main className="flex flex-1 items-center py-12">
          <div className="mx-auto w-full max-w-sm">{children}</div>
        </main>
      </div>
      <aside
        aria-hidden="true"
        className="relative hidden overflow-hidden border-l border-border-subtle bg-surface-sunken lg:flex lg:flex-col lg:justify-center lg:px-16"
      >
        <p className="font-display-tight max-w-md text-3xl text-fg">
          Alt gjestene lurer på –{" "}
          <em className="text-brand">samlet på ett sted</em>, før de rekker å spørre.
        </p>
        <GuidePreviewIllustration className="mt-12" />
      </aside>
    </div>
  );
}
