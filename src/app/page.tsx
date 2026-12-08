"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { WelcomeScreen } from "@/components/welcome-screen";
import { baselineBank } from "@/data";
import { baselineView } from "@/lib/engine/baseline";
import { useBaseline } from "@/lib/store/baseline";
import { useCourses } from "@/lib/store/courses";
import { useSettings } from "@/lib/store/settings";
import { useStory } from "@/lib/store/story";

const never = () => () => {};

/*
 * ?demo=1 opens the demo. A new learner meets the door. Someone who finished setup
 * does the first little job (Chapter 1) if they haven't, then goes on to the baseline until it's done, then to where to start, and once a
 * subject is chosen, straight back into it.
 */
export default function Home() {
  const router = useRouter();
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  const [settings] = useSettings();
  const [baseline] = useBaseline();
  const [courses] = useCourses();
  const [story] = useStory();
  const demo = hydrated && new URLSearchParams(window.location.search).get("demo") === "1";
  const goOn = hydrated && (demo || settings.onboarded);

  useEffect(() => {
    if (!goOn || !baseline || !courses || !story) return;
    if (demo) router.replace("/demo");
    // Chapter 1 comes straight after setup, before the baseline starts; skippable, never repeated.
    else if (!story.firstHop && !baseline.started) router.replace("/first-hop");
    else if (baselineView(baseline, baselineBank).kind !== "done") router.replace("/baseline");
    else router.replace(courses.chosen[0] ? `/learn/${courses.chosen[0]}` : "/subjects");
  }, [goOn, demo, baseline, courses, story, router]);

  // Nothing until the browser knows who this is, so a returning learner never sees the door flash.
  return hydrated && !goOn ? <WelcomeScreen /> : null;
}
