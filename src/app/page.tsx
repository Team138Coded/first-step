import { redirect } from "next/navigation";

// Today is the app. Onboarding will sit in front of it for first visits.
export default function Home() {
  redirect("/today");
}
