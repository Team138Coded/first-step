import type { Metadata } from "next";
import { CharacterSheet } from "@/components/character-sheet";

export const metadata: Metadata = { title: "Characters · First Step", robots: { index: false } };

export default function CharactersPage() {
  return <CharacterSheet />;
}
