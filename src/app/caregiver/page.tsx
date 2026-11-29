import type { Metadata } from "next";
import { CaregiverScreen } from "@/components/caregiver-screen";

export const metadata: Metadata = { title: "Caregiver · First Step", robots: { index: false } };

export default function CaregiverPage() {
  return <CaregiverScreen />;
}
