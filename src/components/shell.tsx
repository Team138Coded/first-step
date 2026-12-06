import Link from "next/link";
import type { ReactNode } from "react";
import { DemoEntry } from "./demo-entry";
import { NavLinks } from "./nav-links";

/** Every page: a skip link, a header with the main links, and one main landmark. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:left-3 focus:z-50 focus:bg-paper focus:px-6 focus:py-3 focus:font-bold focus:text-on-paper"
      >
        Skip to content
      </a>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b-2 border-ink/70 bg-sheet px-6 py-2 sm:px-12">
        <Link
          href="/"
          className="inline-flex min-h-12 items-center text-body font-bold text-ink"
        >
          First Step
        </Link>
        <NavLinks />
      </header>
      <DemoEntry />
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </main>
    </>
  );
}
