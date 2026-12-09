"use client";

import { useState } from "react";
import { Button } from "./button";

/** Everything First Step saves lives in this browser under this prefix. */
const PREFIX = "first-step-";

const ownKeys = () => Object.keys(localStorage).filter((k) => k.startsWith(PREFIX));

/**
 * DESIGN.md 11: local-first storage with easy export and delete. Save a copy of everything
 * this browser holds for First Step, or delete it all. Deleting asks once more, in plain words.
 */
export function YourData() {
  const [asking, setAsking] = useState(false);

  function saveCopy() {
    const data = Object.fromEntries(ownKeys().map((k) => [k, localStorage.getItem(k)]));
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "first-step-my-data.json" });
    a.click();
    URL.revokeObjectURL(url);
  }

  function deleteAll() {
    ownKeys().forEach((k) => localStorage.removeItem(k));
    // A full load so every screen forgets what it read, then setup starts fresh.
    window.location.assign(new URL("/", window.location.origin).href);
  }

  return (
    <section aria-labelledby="your-data" className="mt-16 flex flex-col gap-3">
      <h2 id="your-data" className="text-heading font-bold">
        Your data
      </h2>
      <p className="max-w-prose">Everything First Step keeps is saved in this browser only. Nothing is sent anywhere.</p>
      <div>
        <Button onClick={saveCopy}>Save a copy of my data</Button>
      </div>
      {asking ? (
        <div role="group" aria-labelledby="delete-question" className="flex flex-col gap-3">
          <p id="delete-question" className="font-bold">
            Delete everything? Your settings, tasks, lessons and story will be gone from this browser. This can&apos;t be undone.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={deleteAll}>Yes, delete everything</Button>
            <Button variant="primary" autoFocus onClick={() => setAsking(false)}>
              Keep my data
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button variant="quiet" onClick={() => setAsking(true)}>
            Delete all my data
          </Button>
        </div>
      )}
    </section>
  );
}
