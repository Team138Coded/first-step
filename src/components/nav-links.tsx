"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** DESIGN.md 5: five labelled tabs with icons. Labels always show; icons are decoration. */
const TABS: { href: string; label: string; icon: ReactNode; also?: string[] }[] = [
  { href: "/today", label: "Today", icon: <path d="M12 3v2M12 19v2M5 12H3M21 12h-2M7 7 5.6 5.6M18.4 18.4 17 17M7 17l-1.4 1.4M18.4 5.6 17 7M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" {...stroke} /> },
  { href: "/tasks", label: "Tasks", icon: <path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" {...stroke} /> },
  { href: "/subjects", label: "Learn", icon: <path d="M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2ZM20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2Z" {...stroke} />, also: ["/learn", "/baseline"] },
  { href: "/path", label: "Path", icon: <path d="M6 20c0-6 12-4 12-10a4 4 0 0 0-8 0M6 20h.01M18 4h.01" {...stroke} /> },
  { href: "/more", label: "More", icon: <path d="M5 12h.01M12 12h.01M19 12h.01" {...stroke} strokeWidth={3} />, also: ["/settings", "/caregiver", "/helper", "/story", "/help"] },
];

/** Screens that are one thing at a time show no navigation. */
const NO_NAV = ["/", "/setup", "/first-hop"];

/**
 * The bottom tab bar. The current tab has a filled pill and aria-current, not colour alone.
 * In focus mode only More stays, so Settings is always within reach.
 */
export function NavLinks() {
  const path = usePathname();
  if (NO_NAV.includes(path)) return null;
  return (
    <nav aria-label="Main" className="relative z-30 shrink-0 border-t-2 border-ink/15 bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_10px_var(--shadow-ink)]">
      <ul className="mx-auto flex max-w-page">
        {TABS.map(({ href, label, icon, also = [] }) => {
          const here = path === href || also.some((p) => path.startsWith(p));
          return (
            <li key={href} className="min-w-0 flex-1" data-chrome={href === "/more" ? undefined : ""}>
              <Link
                href={href}
                aria-current={here ? "page" : undefined}
                className="flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-label font-bold text-ink"
              >
                <span aria-hidden className={cn("flex h-8 w-full max-w-14 items-center justify-center rounded-[var(--radius-pill)]", here && "bg-lavender")}>
                  <svg viewBox="0 0 24 24" className="h-6 w-6" focusable="false">
                    {icon}
                  </svg>
                </span>
                <span className={cn("max-w-full truncate", here && "underline decoration-2 underline-offset-4")}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
