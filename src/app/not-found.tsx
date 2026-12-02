import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-(--container-form) content-center gap-6 px-(--space-gutter) py-16">
      <LogoMark className="size-10" />
      <h1 className="font-display-tight text-3xl text-fg">Siden finnes ikke</h1>
      <p className="text-fg-muted">Lenken kan være feil, eller siden er flyttet eller slettet.</p>
      <div>
        <Button asChild>
          <Link href="/">Til forsiden</Link>
        </Button>
      </div>
    </main>
  );
}
