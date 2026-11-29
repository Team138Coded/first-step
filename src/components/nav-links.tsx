"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/today", label: "Today" },
  { href: "/learn", label: "Learn" },
  { href: "/path", label: "Your path" },
  { href: "/settings", label: "Settings" },
];

/** The current page is marked with aria-current and a solid underline, not by colour alone. */
export function NavLinks() {
  const path = usePathname();
  // Onboarding is one thing at a time: no navigation until it's done.
  if (path === "/onboarding") return null;
  return (
    <nav aria-label="Main">
      <ul className="flex flex-wrap gap-x-1">
        {LINKS.map(({ href, label }) => {
          const here = path === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={here ? "page" : undefined}
                className={`inline-flex min-h-12 items-center rounded-full px-3 text-small font-bold text-lagoon-deep underline-offset-4 hover:bg-lagoon/10 ${here ? "underline decoration-[3px]" : "decoration-transparent"}`}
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
