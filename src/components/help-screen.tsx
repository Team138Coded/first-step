import Link from "next/link";

export const SAYINGS: [string, string][] = [
  ["Done", "I did it. Go to the next small thing."],
  ["Make it smaller", "Break this step into smaller ones."],
  ["Not now", "Try something else for now."],
  ["Repeat", "Say the step again, in simpler words."],
  ["Why", "Say why this step was picked."],
  ["Help", "Say what you can do here."],
  ["Start", "Read the step I'm on."],
  ["Pause or stop", "Stop listening."],
];

/** Help: every button, and the words that do the same thing by voice. */
export function HelpScreen() {
  return (
    <div className="mx-auto w-full max-w-page px-5 py-6 sm:px-0">
      <h1 className="text-heading font-bold">Help</h1>
      <p className="mt-2">Every button on Today has words you can say instead. Press Talk first, then say:</p>
      <dl className="mt-4 flex flex-col gap-3">
        {SAYINGS.map(([say, does]) => (
          <div key={say} className="rounded-[var(--radius-card)] bg-card px-5 py-3 sheet-edge">
            <dt className="font-bold">&ldquo;{say}&rdquo;</dt>
            <dd className="text-ink-muted">{does}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4">Nothing here can be failed. You can stop at any time, and come back when you like.</p>
      <Link href="/today" className="mt-4 inline-flex min-h-12 items-center font-bold text-accent underline decoration-2 underline-offset-4">
        Back to Today
      </Link>
    </div>
  );
}
