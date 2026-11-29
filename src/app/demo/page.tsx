import type { Metadata } from "next";
import { DemoScreen } from "@/components/demo-screen";

export const metadata: Metadata = { title: "Demo · First Step" };

export default function DemoPage() {
  return <DemoScreen />;
}
