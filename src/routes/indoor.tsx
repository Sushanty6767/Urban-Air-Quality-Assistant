import { createFileRoute } from "@tanstack/react-router";
import { IndoorPage } from "@/components/clearair/pages";
import { pageHead } from "@/lib/clearair/data";
export const Route = createFileRoute("/indoor")({
  head: () =>
    pageHead(
      "Indoor Air Quality",
      "Affordable indoor air-quality improvements and practical HEPA filtration guidance.",
    ),
  component: IndoorPage,
});
