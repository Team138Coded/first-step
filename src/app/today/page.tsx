import type { Metadata } from "next";
import { TodayScreen } from "@/components/today-screen";

export const metadata: Metadata = { title: "Today · First Step" };

export default function TodayPage() {
  return <TodayScreen />;
}
