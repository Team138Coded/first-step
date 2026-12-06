import type { Metadata } from "next";
import { SetupScreen } from "@/components/setup-screen";

export const metadata: Metadata = { title: "Setup · First Step" };

export default function SetupPage() {
  return <SetupScreen />;
}
