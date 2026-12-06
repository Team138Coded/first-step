"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/today", label: "Today" },
  { href: "/subjects", label: "Learn" },
  { href: "/path", label: "Your path" },
  { href: "/settings", label: "Settings" },
];

/** Screens that are one thing at a time: the welcome and setup show no navigation. */
const NO_NAV = ["/", "/setup"];

/**
 * The main links. The current page is underlined thickly and marked aria-current,
 * not shown by colour alone. In focus mode only Settings stays, so there is always a way back.
 */
export function NavLinks() {
  const path = usePathname();
  if (NO_NAV.includes(path)) return null;
  return (
    <nav aria-label="Main" className="max-w-full">
      {/* One row, never wrapping; at large text sizes the row scrolls inside itself. */}
      <ul className="flex flex-nowrap items-center gap-x-1 overflow-x-auto">
        {LINKS.map(({ href, label }) => {
          const here = path === href || (href === "/subjects" && path.startsWith("/learn/"));
          return (
            <li key={href} className="shrink-0" data-chrome={href === "/settings" ? undefined : ""}>
              <Link
                href={href}
                aria-current={here ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-12 items-center px-2.5 font-bold text-fold-deep underline-offset-8 sm:px-4",
                  here ? "text-ink underline decoration-4" : "underline decoration-2 hover:decoration-4",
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
