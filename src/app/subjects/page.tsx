import type { Metadata } from "next";
import { SubjectsScreen } from "@/components/subjects-screen";

export const metadata: Metadata = { title: "Where to start · First Step" };

export default function SubjectsPage() {
  return <SubjectsScreen />;
}
