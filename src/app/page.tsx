"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { currentSettings } from "@/lib/store/settings";

// First visit goes to onboarding; after that, straight to Today.
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace(currentSettings().onboarded ? "/today" : "/onboarding");
  }, [router]);
  return null;
}
