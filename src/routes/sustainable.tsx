import { createFileRoute } from "@tanstack/react-router";
import { SustainablePage } from "@/components/clearair/pages";
import { pageHead } from "@/lib/clearair/data";
export const Route = createFileRoute("/sustainable")({
  head: () =>
    pageHead(
      "Sustainable Living",
      "Record low-emission actions and understand estimated carbon savings.",
    ),
  component: SustainablePage,
});
