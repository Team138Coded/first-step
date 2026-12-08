"use client";

import { useMemo, useSyncExternalStore } from "react";
import { hourRate, type HourBuckets } from "@/core/scheduler.ts";
import { planWeek, type WeekPlan } from "@/lib/engine/checkins";
import { useSettings } from "./settings";
import { useTodaySnapshot } from "./today";

const noSubscribe = () => () => {};

/**
 * This week's check-in plan, the same on Today, the Helper screen and the caregiver view.
 * Soft preference: hours when the person tends to start things (H from Today's history).
 * Undefined during server render.
 */
export function useWeekPlan(): WeekPlan | undefined {
  const client = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [settings] = useSettings();
  const today = useTodaySnapshot();
  const plan = settings.checkins;
  // Today's state is a new object after every answer; only its hour history matters here.
  const hoursKey = JSON.stringify(today?.hours ?? null);
  return useMemo(() => {
    if (!client) return undefined;
    const hours = JSON.parse(hoursKey) as HourBuckets | null;
    return planWeek(plan, hours ? (h) => hourRate(hours, h) : undefined);
  },
    // The plan object is rebuilt on every settings read; its fields are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plan.caregiver.start, plan.caregiver.end, plan.routine.start, plan.routine.end, plan.gap, plan.max, hoursKey, client],
  );
}
