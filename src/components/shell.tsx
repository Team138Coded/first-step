import Link from "next/link";
import type { ReactNode } from "react";
import { DemoEntry } from "./demo-entry";
import { NavLinks } from "./nav-links";

/** Every page: a skip link, a quiet header, and one main landmark. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-pool focus:px-6 focus:py-3 focus:font-bold focus:text-ink"
      >
        Skip to content
      </a>
      <header className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 sm:px-12">
        <Link href="/" className="inline-flex min-h-12 items-center text-small font-bold text-ink-soft">
          First Step
        </Link>
        <NavLinks />
      </header>
      <DemoEntry />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
    </>
  );
}
