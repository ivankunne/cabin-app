import Image from "next/image";
import Link from "next/link";
import { photos } from "@/assets/photos";
import { Logo } from "@/components/brand/logo";
import { brand } from "@/lib/brand";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-(--space-gutter) py-8">
        <Link href="/" className="self-start rounded-sm" aria-label="Til forsiden">
          <Logo />
        </Link>
        <main className="flex flex-1 items-center py-12">
          <div className="mx-auto w-full max-w-sm">{children}</div>
        </main>
        <p className="text-sm text-fg-subtle">{brand.tagline}.</p>
      </div>
      <aside className="relative hidden overflow-hidden lg:m-3 lg:block lg:rounded-2xl">
        <Image
          src={photos.glassCabinStove}
          alt=""
          fill
          priority
          placeholder="blur"
          sizes="55vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-brand-strong/80 via-brand-strong/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-on-brand">
          <p className="eyebrow text-on-brand/80">Vårt oppdrag</p>
          <p className="font-display-tight mt-3 max-w-md text-3xl">Få hvert opphold til å føles som hjemme.</p>
        </div>
      </aside>
    </div>
  );
}
