import type { Metadata } from "next";
import { Suspense } from "react";
import { CourseScreen } from "@/components/course-screen";
import { curricula } from "@/data";

export const metadata: Metadata = { title: "Learn · First Step" };

export function generateStaticParams() {
  return curricula.map((c) => ({ subject: c.id }));
}

async function Course({ params }: { params: Promise<{ subject: string }> }) {
  const { subject } = await params;
  return <CourseScreen subjectId={subject} />;
}

/** The screen shows nothing until the browser has the saved place, so the fallback is empty too. */
export default function CoursePage({ params }: { params: Promise<{ subject: string }> }) {
  return (
    <Suspense fallback={null}>
      <Course params={params} />
    </Suspense>
  );
}
