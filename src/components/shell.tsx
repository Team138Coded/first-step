import Link from "next/link";
import type { ReactNode } from "react";
import { DemoEntry } from "./demo-entry";
import { NavLinks } from "./nav-links";

/** Every page: a skip link, a slim header, one main landmark, and the bottom tab bar. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:left-3 focus:z-50 focus:bg-card focus:px-6 focus:py-3 focus:font-bold focus:text-ink"
      >
        Skip to content
      </a>
      <header className="flex items-center px-5 py-1 sm:px-12">
        <Link
          href="/"
          className="inline-flex min-h-12 items-center text-body font-bold text-ink"
        >
          First Step
        </Link>
      </header>
      <DemoEntry />
      {/* Main scrolls on its own, so the tab bar below it never covers a button. */}
      <main id="main" tabIndex={-1} className="flex min-h-0 flex-1 flex-col overflow-y-auto outline-none">
        {children}
      </main>
      <NavLinks />
    </>
  );
}
