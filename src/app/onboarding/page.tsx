import { redirect } from "next/navigation";

/** The old welcome now lives at /setup. */
export default function OnboardingPage() {
  redirect("/setup");
}
