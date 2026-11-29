import type { Metadata } from "next";
import { PathScreen } from "@/components/path-screen";

export const metadata: Metadata = { title: "Your path · First Step" };

export default function PathPage() {
  return <PathScreen />;
}
