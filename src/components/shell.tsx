import Link from "next/link";
import type { ReactNode } from "react";
import { DemoEntry } from "./demo-entry";
import { NavLinks } from "./nav-links";

/** Every page: a skip link, a header of paper tabs along one crank line, and one main landmark. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:left-3 focus:z-50 focus:bg-paper focus:px-6 focus:py-3 focus:font-bold focus:text-on-paper"
      >
        Skip to content
      </a>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b-2 border-ink/70 px-6 pt-4 sm:px-12">
        <Link
          href="/"
          className="paper-cut mb-2 inline-flex min-h-12 items-center bg-ink px-4 font-stencil text-label font-bold tracking-[0.12em] text-board uppercase"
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
