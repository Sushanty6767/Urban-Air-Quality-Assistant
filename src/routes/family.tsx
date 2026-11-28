import { createFileRoute } from "@tanstack/react-router";
import { FamilyPage } from "@/components/clearair/pages";
import { pageHead } from "@/lib/clearair/data";
export const Route = createFileRoute("/family")({
  head: () =>
    pageHead(
      "Family & Community",
      "Private household pollution guidance and community clean-air challenges.",
    ),
  component: FamilyPage,
});
