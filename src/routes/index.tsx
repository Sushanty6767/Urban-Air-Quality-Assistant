import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/clearair/dashboard";
import { pageHead } from "@/lib/clearair/data";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Dashboard",
      "Your personalized air-quality dashboard with practical pollution protection and sustainability progress.",
    ),
  component: Dashboard,
});
