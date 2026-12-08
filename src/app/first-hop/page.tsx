import type { Metadata } from "next";
import { FirstHopScreen } from "@/components/first-hop-screen";

export const metadata: Metadata = { title: "Your first little job · First Step" };

export default function FirstHopPage() {
  return <FirstHopScreen />;
}
