import type { Metadata } from "next";
import { OnboardingScreen } from "@/components/onboarding-screen";

export const metadata: Metadata = { title: "Welcome · First Step" };

export default function OnboardingPage() {
  return <OnboardingScreen />;
}
