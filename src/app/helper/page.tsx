import type { Metadata } from "next";
import { HelperScreen } from "@/components/helper-screen";

export const metadata: Metadata = { title: "The Helper · First Step" };

export default function HelperPage() {
  return <HelperScreen />;
}
