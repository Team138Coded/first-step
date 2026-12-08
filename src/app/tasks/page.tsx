import type { Metadata } from "next";
import { TasksScreen } from "@/components/tasks-screen";

export const metadata: Metadata = { title: "Your tasks · First Step" };

export default function TasksPage() {
  return <TasksScreen />;
}
