"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type {
  GabyConversationMessage,
} from "@/lib/gaby/core/gabyIntelligence";

export default function GabyExperimentPage() {
  const [messages, setMessages] = useState<
    GabyConversationMessage[]
  >([]);

  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  async function sendMessage(event: FormEvent) {
    event.preventDefault();

    const text = question.trim();

    if (!text || loading) return;

    const nextMessages: GabyConversationMessage[] = [
      ...messages,
      {
        role: "user",
        content: text,
      },
    ];

    setMessages(nextMessages);
    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/gaby-experiment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: nextMessages.slice(-30),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Request failed.");
      }

      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: data.answer,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to Gaby."
      );

      setMessages(messages);
      setQuestion(text);
    } finally {
      setLoading(false);
    }
  }

  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  return (
    <main className="flex h-[100dvh] flex-col bg-black text-white">
      <header className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
        <div>
          <h1 className="text-xl font-semibold text-cyan-400">
            Gaby
          </h1>

          <p className="text-xs text-zinc-500">
            Independent Intelligence Experiment
          </p>
        </div>

        <button
          disabled={loading}
          onClick={() => {
            setMessages([]);
            setQuestion("");
            setError("");
          }}
          className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 disabled:opacity-40"
        >
          New conversation
        </button>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-6 px-5 py-8">
          {messages.length === 0 && (
            <div className="py-24 text-center">
              <h2 className="text-3xl font-semibold">
                Talk to Gaby
              </h2>

              <p className="mt-3 text-zinc-500">
                Start a natural conversation.
              </p>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={
                message.role === "user"
                  ? "flex justify-end"
                  : "flex justify-start"
              }
            >
              <div
                className={
                  message.role === "user"
                    ? "max-w-[85%] whitespace-pre-wrap rounded-2xl bg-zinc-800 px-4 py-3"
                    : "max-w-full whitespace-pre-wrap leading-relaxed text-zinc-200"
                }
              >
                {message.role === "assistant" && (
                  <div className="mb-2 text-sm font-semibold text-cyan-400">
                    Gaby
                  </div>
                )}

                {message.content}
              </div>
            </div>
          ))}

          {loading && (
            <p className="animate-pulse text-sm text-cyan-400">
              Gaby is thinking...
            </p>
          )}

          {error && (
            <p className="text-sm text-red-400">
              {error}
            </p>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <form
        onSubmit={sendMessage}
        className="border-t border-zinc-800 px-4 py-4"
      >
        <div className="mx-auto flex max-w-3xl gap-3">
          <input
            value={question}
            onChange={(event) =>
              setQuestion(event.target.value)
            }
            placeholder="Message Gaby..."
            maxLength={8000}
            autoComplete="off"
            className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 outline-none focus:border-cyan-500"
          />

          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="rounded-xl bg-cyan-400 px-5 py-3 font-semibold text-black disabled:opacity-40"
          >
            Send
          </button>
        </div>
      </form>
    </main>
  );
}