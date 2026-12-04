"use client";

export default function GuideError({ reset }: { reset: () => void }) {
  return (
    <main role="alert" className="mx-auto grid min-h-dvh max-w-(--container-guide) content-center gap-4 px-5">
      <h1 className="font-display-tight text-3xl text-fg">
        Guiden kunne ikke lastes <span className="block text-xl text-fg-muted">The guide couldn&apos;t load</span>
      </h1>
      <p className="text-md text-fg-muted">Sjekk nettforbindelsen og prøv igjen. · Check your connection and try again.</p>
      <div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-11 items-center rounded-md bg-brand px-5 font-medium text-on-brand hover:bg-brand-hover"
        >
          Prøv igjen · Try again
        </button>
      </div>
    </main>
  );
}
