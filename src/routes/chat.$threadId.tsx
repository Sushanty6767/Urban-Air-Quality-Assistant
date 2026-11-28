import { createFileRoute } from "@tanstack/react-router";
import { AssistantPage } from "@/components/clearair/assistant";
import { pageHead } from "@/lib/clearair/data";
export const Route = createFileRoute("/chat/$threadId")({
  head: () =>
    pageHead(
      "Your conversation",
      "Private, session-only pollution advice from ClearAir Assistant.",
    ),
  component: ChatRoute,
});
function ChatRoute() {
  const { threadId } = Route.useParams();
  return <AssistantPage threadId={threadId} />;
}
