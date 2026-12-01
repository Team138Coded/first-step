"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/today", label: "Today" },
  { href: "/learn", label: "Learn" },
  { href: "/path", label: "Your path" },
  { href: "/settings", label: "Settings" },
];

/**
 * Paper tabs standing on the header's crank line. The current page's tab is filled
 * pulp white and rises flush with the line, with aria-current: not colour alone.
 */
export function NavLinks() {
  const path = usePathname();
  // Onboarding is one thing at a time: no navigation until it's done.
  if (path === "/onboarding") return null;
  return (
    <nav aria-label="Main" className="max-w-full">
      {/* One row of tabs, never wrapping; at large text sizes the row scrolls inside itself. */}
      <ul className="flex flex-nowrap items-end gap-x-1 overflow-x-auto">
        {LINKS.map(({ href, label }) => {
          const here = path === href;
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={here ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-12 items-center border-2 border-b-0 px-2.5 font-stencil sm:px-4 text-label font-bold uppercase transition-[padding] duration-150 ease-out",
                  here
                    ? "border-ink bg-paper pb-1 text-on-paper"
                    : "mb-1 border-transparent text-fold-deep underline decoration-2 underline-offset-4 hover:border-ink-soft",
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
