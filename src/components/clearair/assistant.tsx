import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Wind, Plus, MessageCircle, Trash2, Copy, RotateCcw } from "lucide-react";
import type { UIMessage, ChatStatus } from "ai";
import { Button } from "@/components/ui/button";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
  MessageActions,
  MessageAction,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { useAir } from "@/lib/clearair/context";
import { assistantContext } from "@/lib/clearair/data";
import { supabase } from "@/integrations/supabase/client";
import { PageHeading } from "./shell";
import { toast } from "sonner";
const suggestions = [
  "How can I protect my family today?",
  "How can I improve indoor air on a budget?",
  "Is outdoor exercise a good idea today?",
];
export function AssistantPage({ threadId }: { threadId?: string }) {
  const { threads, setThreads } = useAir();
  const navigate = useNavigate();
  const thread = threads.find((t) => t.id === threadId);
  function create() {
    const id = crypto.randomUUID();
    setThreads((prev) => [...prev, { id, title: "New conversation", messages: [] }]);
    void navigate({ to: "/chat/$threadId", params: { threadId: id } });
  }
  return (
    <>
      <PageHeading
        title="A little clarity, whenever you need it."
        description="Practical, personalized advice from your ClearAir Assistant."
      />
      <div className="chat-layout">
        <aside className="chat-threads">
          <Button onClick={create} className="w-full mb-5">
            <Plus />
            New conversation
          </Button>
          <p className="text-[10px] font-semibold uppercase text-muted-foreground mb-3">
            This session
          </p>
          {threads.map((t) => (
            <div className="flex items-center mb-1" key={t.id}>
              <Button
                variant={t.id === threadId ? "secondary" : "ghost"}
                className="justify-start min-w-0 flex-1"
                asChild
              >
                <Link to="/chat/$threadId" params={{ threadId: t.id }}>
                  <MessageCircle size={15} />
                  <span className="truncate">{t.title}</span>
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 shrink-0"
                aria-label={`Delete ${t.title}`}
                onClick={() => {
                  setThreads((prev) => prev.filter((p) => p.id !== t.id));
                  if (t.id === threadId) void navigate({ to: "/assistant" });
                }}
              >
                <Trash2 size={13} />
              </Button>
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground mt-5 leading-relaxed">
            Conversations disappear when this page is reloaded.
          </p>
        </aside>
        {thread ? (
          <ChatWindow key={thread.id} threadId={thread.id} />
        ) : (
          <section className="chat-main">
            <div className="chat-welcome">
              <div className="brand-mark mx-auto !size-14">
                <Wind size={34} />
              </div>
              <h2>{threadId ? "This conversation has expired." : "Breathe easier. Ask away."}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {threadId
                  ? "Session-only conversations are not restored after a reload. Start a new conversation whenever you need a little clarity."
                  : "From school runs to indoor air, find practical steps that fit your everyday life."}
              </p>
              <Button className="mt-7" onClick={create}>
                <Plus />
                Start a conversation
              </Button>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
function ChatWindow({ threadId }: { threadId: string }) {
  const { threads, setThreads, air, occupation, user } = useAir();
  const thread = threads.find((t) => t.id === threadId);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    textarea.current?.focus();
    return () => controller.current?.abort();
  }, []);
  const messages = thread?.messages ?? [];
  function update(messages: UIMessage[]) {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages,
              title:
                t.title === "New conversation"
                  ? (
                      messages
                        .find((m) => m.role === "user")
                        ?.parts.filter((p) => p.type === "text")
                        .map((p) => p.text)
                        .join("") ?? t.title
                    ).slice(0, 32)
                  : t.title,
            }
          : t,
      ),
    );
  }
  async function send(text: string, retry = false) {
    if (!text.trim() && !retry) return;
    if (!user) {
      toast.info("Sign in to chat with ClearAir Assistant.");
      return;
    }
    setError("");
    setDraft("");
    const history = retry
      ? messages.filter(
          (m) => m.role === "user" || m.parts.some((p) => p.type === "text" && p.text),
        )
      : [
          ...messages,
          {
            id: crypto.randomUUID(),
            role: "user" as const,
            parts: [{ type: "text" as const, text }],
          },
        ];
    const assistantId = crypto.randomUUID();
    let output = "";
    update(history);
    setStatus("submitted");
    textarea.current?.focus();
    const abort = new AbortController();
    controller.current = abort;
    let completed = false;
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Please sign in again.");
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          messages: history.map((m) => ({
            role: m.role,
            content: m.parts
              .filter((p) => p.type === "text")
              .map((p) => p.text)
              .join("\n"),
          })),
          context: assistantContext(air, occupation),
        }),
        signal: abort.signal,
      });
      if (!response.ok) {
        const body = await response.json();
        throw new Error(typeof body.error === "string" ? body.error : "Assistant unavailable.");
      }
      if (!response.body) throw new Error("No response received.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() ?? "";
        for (const chunk of chunks) {
          const lines = chunk
            .split("\n")
            .filter((l) => l.startsWith("data:"))
            .map((l) => l.slice(5).trim())
            .join("\n");
          if (!lines || lines === "[DONE]") continue;
          const event = JSON.parse(lines);
          if (event.type === "response.output_text.delta" && typeof event.delta === "string") {
            output += event.delta;
            setStatus("streaming");
            update([
              ...history,
              { id: assistantId, role: "assistant", parts: [{ type: "text", text: output }] },
            ]);
          }
          if (event.type === "response.refusal.delta")
            throw new Error("The assistant cannot provide that advice.");
          if (event.type === "response.completed") completed = true;
          if (
            event.type === "error" ||
            event.type === "response.failed" ||
            event.type === "response.incomplete" ||
            event.error
          )
            throw new Error(
              "The response did not finish. Your message and partial answer are preserved.",
            );
        }
      }
      if (!completed) throw new Error("The response ended early. Your message is preserved.");
      setStatus("ready");
    } catch (e) {
      if (abort.signal.aborted) setStatus("ready");
      else {
        setError(e instanceof Error ? e.message : "The assistant could not respond.");
        setStatus("error");
        setDraft(text);
      }
    } finally {
      controller.current = null;
      textarea.current?.focus();
    }
  }
  return (
    <section className="chat-main">
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="px-2">
          {messages.length === 0 && (
            <div className="chat-welcome !my-6">
              <div className="brand-mark mx-auto !size-12">
                <Wind size={28} />
              </div>
              <h2>What’s on your mind today?</h2>
              <p className="text-xs text-muted-foreground">
                {air.city} · indicative AQI {air.aqi} · {air.demo ? "Demo data" : "Modelled data"}
              </p>
              <div className="flex flex-col gap-2 mt-7">
                {suggestions.map((s) => (
                  <Button
                    key={s}
                    variant="outline"
                    className="h-auto py-3 whitespace-normal text-left justify-start"
                    onClick={() => void send(s)}
                  >
                    {s}
                    <MessageCircle className="ml-auto shrink-0" />
                  </Button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m) => (
            <Message from={m.role} key={m.id}>
              <MessageContent
                className={
                  m.role === "user"
                    ? "group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground"
                    : ""
                }
              >
                {m.parts.map((part, i) =>
                  part.type === "text" ? (
                    <MessageResponse
                      key={i}
                      isAnimating={status === "streaming" && m.id === messages.at(-1)?.id}
                    >
                      {part.text}
                    </MessageResponse>
                  ) : null,
                )}
              </MessageContent>
              {m.role === "assistant" && (
                <MessageActions>
                  <MessageAction
                    tooltip="Copy answer"
                    onClick={() => {
                      void navigator.clipboard.writeText(
                        m.parts
                          .filter((p) => p.type === "text")
                          .map((p) => p.text)
                          .join("\n"),
                      );
                      toast.success("Answer copied.");
                    }}
                  >
                    <Copy size={13} />
                  </MessageAction>
                </MessageActions>
              )}
            </Message>
          ))}
          {status === "submitted" && <Shimmer>Considering your air and your day…</Shimmer>}
          {error && (
            <div role="alert" className="text-sm text-destructive">
              <p>{error}</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={() => void send("", true)}
              >
                <RotateCcw />
                Try again
              </Button>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      {!user && (
        <div className="text-center py-3 text-xs">
          <Button variant="link" asChild>
            <Link to="/auth">Sign in to use ClearAir Assistant</Link>
          </Button>
        </div>
      )}
      <PromptInput onSubmit={({ text }) => send(text)}>
        <PromptInputTextarea
          ref={textarea}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask about your air, your home, or your day…"
          aria-label="Message ClearAir Assistant"
          maxLength={25000}
        />
        <PromptInputFooter>
          <span className="text-[10px] text-muted-foreground">
            AI-generated guidance · not medical advice
          </span>
          <PromptInputSubmit
            status={status}
            disabled={!user || (status === "ready" && !draft.trim())}
            onStop={() => controller.current?.abort()}
          />
        </PromptInputFooter>
      </PromptInput>
    </section>
  );
}
