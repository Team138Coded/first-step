"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { currentSettings } from "@/lib/store/settings";

// ?demo=1 opens the demo. Otherwise a first visit goes to onboarding, and later ones to Today.
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo") === "1") router.replace("/demo");
    else router.replace(currentSettings().onboarded ? "/today" : "/onboarding");
  }, [router]);
  return null;
}
