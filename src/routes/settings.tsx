import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/components/clearair/pages";
import { pageHead } from "@/lib/clearair/data";
export const Route = createFileRoute("/settings")({
  head: () =>
    pageHead(
      "Your Settings",
      "Personalize ClearAir AI with your location, lifestyle and appearance.",
    ),
  component: SettingsPage,
});
