import { createFileRoute } from "@tanstack/react-router";
import { AssistantPage } from "@/components/clearair/assistant";
import { pageHead } from "@/lib/clearair/data";
export const Route = createFileRoute("/assistant")({
  head: () =>
    pageHead(
      "ClearAir Assistant",
      "Session-only conversations with your personalized AI pollution adviser.",
    ),
  component: AssistantPage,
});
