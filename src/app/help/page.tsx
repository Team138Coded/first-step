import type { Metadata } from "next";
import { HelpScreen } from "@/components/help-screen";

export const metadata: Metadata = { title: "Help · First Step" };

export default function HelpPage() {
  return <HelpScreen />;
}
