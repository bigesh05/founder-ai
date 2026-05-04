"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { RequireUser } from "@/components/RequireUser";
import { apiRequest, type AuthUser, type ChatHistoryMessage } from "@/lib/api";

type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  content: string;
};

const starterPrompts = [
  "How should I validate my startup idea this week?",
  "What should I improve before speaking to investors?",
  "Help me identify the biggest risks in my business model.",
];

export default function MentorPage() {
  return (
    <RequireUser>
      {(user) => <MentorContent user={user} />}
    </RequireUser>
  );
}

function MentorContent({ user }: { user: AuthUser }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      role: "assistant",
      content:
        "Hi, I’m Alex, your AI mentor. Ask me about idea validation, fundraising, pitch strategy, product, customers, or the next step you should take.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const nextId = useRef(2);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    apiRequest<{ messages: ChatHistoryMessage[] }>(`/users/${user.id}/chat-history`)
      .then((data) => {
        if (!data.messages?.length) return;
        setMessages(
          data.messages.map((message) => ({
            id: message.id,
            role: message.role,
            content: message.content,
          })),
        );
        nextId.current = Math.max(...data.messages.map((message) => message.id)) + 1;
      })
      .catch(() => undefined);
  }, [user.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  async function sendMessage(content: string) {
    const question = content.trim();
    if (!question || loading) return;

    const userMessage: ChatMessage = {
      id: nextId.current++,
      role: "user",
      content: question,
    };

    setMessages((current) => [...current, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const data = await apiRequest<{ response?: string; error?: string }>(
        `/chat?user_input=${encodeURIComponent(question)}&role=${encodeURIComponent(user.role)}&user_id=${user.id}`,
      );

      setMessages((current) => [
        ...current,
        {
          id: nextId.current++,
          role: "assistant",
          content: data.response ?? data.error ?? "I could not generate a response.",
        },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: nextId.current++,
          role: "assistant",
          content: error instanceof Error ? error.message : "Something went wrong.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  async function clearHistory() {
    await apiRequest(`/users/${user.id}/chat-history`, { method: "DELETE" });
    setMessages([
      {
        id: 1,
        role: "assistant",
        content:
          "Hi, I’m Alex, your AI mentor. Ask me about idea validation, fundraising, pitch strategy, product, customers, or the next step you should take.",
      },
    ]);
    nextId.current = 2;
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <header className="border-b border-slate-200 pb-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <span className="badge">Always-on guidance layer</span>
            <h1 className="mt-4 text-4xl font-black">Alex AI</h1>
            <p className="mt-2 max-w-2xl text-slate-600">
              Ask practical questions about validation, fundraising, operations, platform data or next steps. Answers adapt to your account type.
            </p>
          </div>
          <button onClick={() => void clearHistory()} className="button-secondary">
            Clear chat
          </button>
        </div>
      </header>

      <section className="flex-1 overflow-y-auto py-6">
        <div className="mx-auto flex max-w-4xl flex-col gap-5">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-5 py-4 shadow-sm sm:max-w-[78%] ${
                  message.role === "user"
                    ? "bg-teal-700 text-white"
                    : "border border-slate-200 bg-white text-slate-800"
                }`}
              >
                <p className="mb-2 text-xs font-bold uppercase opacity-70">
                  {message.role === "user" ? "You" : "Alex AI"}
                </p>
                <div className="whitespace-pre-wrap leading-7">{message.content}</div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="max-w-[92%] rounded-2xl border border-slate-200 bg-white px-5 py-4 text-slate-500 shadow-sm sm:max-w-[78%]">
                Alex AI is thinking...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </section>

      {messages.length === 1 && (
        <div className="mx-auto mb-4 grid w-full max-w-4xl gap-3 md:grid-cols-3">
          {starterPrompts.map((prompt) => (
            <button
              key={prompt}
              onClick={() => void sendMessage(prompt)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={submit} className="mx-auto w-full max-w-4xl border-t border-slate-200 pt-4">
        <div className="flex items-end gap-3 rounded-2xl border border-slate-300 bg-white p-3 shadow-sm">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void sendMessage(input);
              }
            }}
            className="min-h-12 flex-1 resize-none border-0 bg-transparent px-2 py-2 text-slate-900 outline-none"
            placeholder="Ask about your startup..."
            rows={2}
          />
          <button disabled={loading || !input.trim()} className="button-primary disabled:opacity-50">
            Send
          </button>
        </div>
        <p className="mt-2 text-center text-xs text-slate-500">
          AI guidance informs founder decisions and human review. It is not a final judgement.
        </p>
      </form>
    </div>
  );
}
