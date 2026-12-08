import type { Metadata } from "next";
import { StoryGallery } from "@/components/story-gallery";

export const metadata: Metadata = { title: "Story gallery · First Step" };

export default function StoryPage() {
  return <StoryGallery />;
}
