"use client";

import Link from "next/link";
import { SettingsForm } from "./settings-form";
import { YourData } from "./your-data";

export function SettingsScreen() {
  return (
    <div className="mx-auto w-full max-w-page px-6 pt-2 pb-16 sm:px-12">
      <h1 className="pt-6 text-display font-bold">Settings</h1>
      <p className="mt-3 max-w-prose text-ink-soft">Everything here stays on this device.</p>
      <p className="mt-6">
        <Link
          href="/demo"
          className="paper-cut inline-flex min-h-14 items-center border-2 border-ink bg-sheet px-8 text-body font-bold text-ink hover:bg-paper hover:text-on-paper"
        >
          See a demo
        </Link>
      </p>
      <div className="mt-10">
        <SettingsForm />
      </div>
      <YourData />
      <p className="mt-16 text-small text-ink-soft">
        For a caregiver or support worker:{" "}
        <Link href="/caregiver" className="inline-flex min-h-12 items-center font-bold text-fold-deep underline decoration-2 underline-offset-4">
          caregiver view
        </Link>
      </p>
    </div>
  );
}
