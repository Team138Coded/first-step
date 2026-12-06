"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { WelcomeScreen } from "@/components/welcome-screen";
import { baselineItems } from "@/data";
import { baselineView } from "@/lib/engine/baseline";
import { useBaseline } from "@/lib/store/baseline";
import { useSettings } from "@/lib/store/settings";

const never = () => () => {};

/*
 * ?demo=1 opens the demo. A new learner meets the door. Someone who finished setup
 * goes on to the baseline until it's done, and then straight to Today.
 */
export default function Home() {
  const router = useRouter();
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  const [settings] = useSettings();
  const [baseline] = useBaseline();
  const demo = hydrated && new URLSearchParams(window.location.search).get("demo") === "1";
  const goOn = hydrated && (demo || settings.onboarded);

  useEffect(() => {
    if (!goOn || !baseline) return;
    if (demo) router.replace("/demo");
    else router.replace(baselineView(baseline, baselineItems.length).kind === "done" ? "/today" : "/baseline");
  }, [goOn, demo, baseline, router]);

  // Nothing until the browser knows who this is, so a returning learner never sees the door flash.
  return hydrated && !goOn ? <WelcomeScreen /> : null;
}
