import { LogoMark } from "@/components/brand/logo";
import { guestDictionary } from "@/lib/i18n/guest-dictionary";

export default function GuideNotFound() {
  const nb = guestDictionary("nb");
  const en = guestDictionary("en");
  return (
    <main className="mx-auto grid min-h-dvh max-w-(--container-guide) content-center gap-10 px-5 py-16">
      <LogoMark className="size-10" />
      <div lang="nb">
        <h1 className="font-display-tight text-3xl text-fg">{nb.notFoundTitle}</h1>
        <p className="mt-2 text-md text-fg-muted">{nb.notFoundText}</p>
      </div>
      <div lang="en" className="border-t border-border pt-8">
        <h2 className="font-display-tight text-2xl text-fg">{en.notFoundTitle}</h2>
        <p className="mt-2 text-md text-fg-muted">{en.notFoundText}</p>
      </div>
    </main>
  );
}
