import { createFileRoute } from "@tanstack/react-router";
import { RoutinePage } from "@/components/clearair/pages";
import { pageHead } from "@/lib/clearair/data";
export const Route = createFileRoute("/routine")({
  head: () =>
    pageHead(
      "Daily Routine",
      "Generate and save a personalized daily pollution-protection routine.",
    ),
  component: RoutinePage,
});
