import { createFileRoute } from "@tanstack/react-router";
import { AlertsPage } from "@/components/clearair/pages";
import { pageHead } from "@/lib/clearair/data";
export const Route = createFileRoute("/alerts")({
  head: () =>
    pageHead(
      "Pollution Alerts",
      "Manage your pollution alert preferences and current air-quality notices.",
    ),
  component: AlertsPage,
});
