import Link from "next/link";

const LINKS = [
  { href: "/caregiver", label: "The Helper", hint: "What a caregiver or support worker can see, and your say over it." },
  { href: "/story", label: "Story gallery", hint: "Play the story moments again, with the words." },
  { href: "/settings", label: "Settings", hint: "Voice, sounds, text size, contrast, movement and more." },
  { href: "/help", label: "Help", hint: "What the buttons do and what you can say." },
];

/** More (DESIGN.md 5): Helper, Story gallery, Settings and Help, as plain links. */
export function MoreScreen() {
  return (
    <div className="mx-auto w-full max-w-page px-5 py-6 sm:px-0">
      <h1 className="text-heading font-bold">More</h1>
      <ul className="mt-5 flex flex-col gap-3">
        {LINKS.map(({ href, label, hint }) => (
          <li key={href}>
            <Link href={href} className="flex min-h-16 flex-col justify-center rounded-[var(--radius-card)] bg-card px-5 py-3 text-ink sheet-edge">
              <span className="font-bold text-accent underline decoration-2 underline-offset-4">{label}</span>
              <span className="text-ink-muted">{hint}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
