"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

/** ?demo=1 on any page opens the demo, so a link from the README goes straight there. */
export function DemoEntry() {
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (path !== "/demo" && new URLSearchParams(window.location.search).get("demo") === "1") router.replace("/demo");
  }, [path, router]);
  return null;
}
