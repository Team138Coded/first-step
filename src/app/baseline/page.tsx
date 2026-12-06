import type { Metadata } from "next";
import { BaselineScreen } from "@/components/baseline-screen";

export const metadata: Metadata = { title: "Getting to know you · First Step" };

export default function BaselinePage() {
  return <BaselineScreen />;
}
