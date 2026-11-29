import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "./theme-toggle";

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
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/settings" className="inline-flex min-h-12 items-center px-2 text-small font-bold text-lagoon-deep underline decoration-2 underline-offset-4">
            Settings
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
    </>
  );
}
