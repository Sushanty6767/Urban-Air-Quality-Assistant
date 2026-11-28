import { createFileRoute } from "@tanstack/react-router";
import { ImpactPage } from "@/components/clearair/pages";
import { pageHead } from "@/lib/clearair/data";
export const Route = createFileRoute("/impact")({
  head: () =>
    pageHead(
      "Impact Tracker",
      "Track air-quality trends and your personal sustainability progress.",
    ),
  component: ImpactPage,
});
