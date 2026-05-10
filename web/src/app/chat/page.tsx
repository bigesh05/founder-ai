"use client";

import { FormEvent, useEffect, useState } from "react";
import { EmptyState, PageHeader } from "@/components/VisualBits";
import { RequireUser } from "@/components/RequireUser";
import {
  apiRequest,
  type AuthUser,
  type DirectChatUser,
  type DirectConversation,
  type DirectMessage,
} from "@/lib/api";

export default function HumanChatPage() {
  return (
    <RequireUser roles={["founder", "investor", "mentor"]}>
      {(user) => <HumanChatContent user={user} />}
    </RequireUser>
  );
}

function HumanChatContent({ user }: { user: AuthUser }) {
  const [contacts, setContacts] = useState<DirectChatUser[]>([]);
  const [conversations, setConversations] = useState<DirectConversation[]>([]);
  const [selected, setSelected] = useState<DirectConversation | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const conversationByParticipant = new Map(
    conversations
      .filter((conversation) => conversation.participant)
      .map((conversation) => [conversation.participant?.id, conversation]),
  );
  const people = [
    ...conversations
      .filter((conversation) => conversation.participant)
      .map((conversation) => conversation.participant as DirectChatUser),
    ...contacts.filter((contact) => !conversationByParticipant.has(contact.id)),
  ];

  async function loadConversations() {
    const data = await apiRequest<{ conversations: DirectConversation[] }>("/direct-chat/conversations");
    setConversations(data.conversations ?? []);
    return data.conversations ?? [];
  }

  async function loadContacts() {
    const data = await apiRequest<{ contacts: DirectChatUser[] }>("/direct-chat/contacts");
    setContacts(data.contacts ?? []);
  }

  async function loadMessages(conversation: DirectConversation) {
    const data = await apiRequest<{ messages: DirectMessage[] }>(`/direct-chat/conversations/${conversation.id}/messages`);
    setMessages(data.messages ?? []);
  }

  useEffect(() => {
    async function load() {
      try {
        const items = await loadConversations();
        await loadContacts();
        if (items[0]) {
          setSelected(items[0]);
          await loadMessages(items[0]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load chats.");
      }
    }

    void load();
  }, []);

  async function startChat(contact: DirectChatUser) {
    setError("");
    setNotice("");
    try {
      const result = await apiRequest<{ conversation: DirectConversation }>("/direct-chat/conversations", {
        method: "POST",
        body: JSON.stringify({ participant_user_id: contact.id }),
      });
      setSelected(result.conversation);
      await loadConversations();
      await loadMessages(result.conversation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start chat.");
    }
  }

  async function selectConversation(conversation: DirectConversation) {
    setSelected(conversation);
    setError("");
    await loadMessages(conversation);
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const content = String(formData.get("content") ?? "").trim();
    if (!content) return;

    try {
      await apiRequest(`/direct-chat/conversations/${selected.id}/messages`, {
        method: "POST",
        body: JSON.stringify({ content }),
      });
      form.reset();
      setNotice("Message sent.");
      await loadConversations();
      await loadMessages(selected);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send message.");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Human chat"
        title="FounderAI messages"
        description="Message founders, mentors and investors according to the platform access rules."
      />
      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {notice && <p className="mt-6 rounded-lg bg-teal-50 p-3 text-teal-800">{notice}</p>}

      <section className="mt-8 grid gap-6 xl:grid-cols-[320px_1fr]">
        <aside className="grid gap-5">
          <div className="panel p-5">
            <p className="text-sm font-bold uppercase text-slate-400">Start conversation</p>
            <div className="mt-4 grid gap-3">
              {people.length === 0 && (
                <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                  {user.role === "founder"
                    ? "Accepted mentor and investor requests will appear here."
                    : "No available contacts yet."}
                </p>
              )}
              {people.map((person) => {
                const conversation = conversationByParticipant.get(person.id);
                return (
                  <button
                    key={person.id}
                    onClick={() => conversation ? void selectConversation(conversation) : void startChat(person)}
                    className={`rounded-lg border p-4 text-left ${
                      selected?.participant?.id === person.id ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <p className="font-black">{person.display_name || person.full_name || person.email}</p>
                    <p className="mt-1 text-sm font-bold text-slate-500">{person.headline || person.role}</p>
                    {conversation?.latest_message && (
                      <p className="mt-2 truncate text-sm text-slate-500">{conversation.latest_message.content}</p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        <section className="panel flex min-h-[640px] flex-col overflow-hidden">
          {!selected ? (
            <div className="p-6">
              <EmptyState
                title="Select a conversation"
                text="Choose a contact or open an existing conversation to begin messaging."
              />
            </div>
          ) : (
            <>
              <div className="border-b border-slate-200 p-5">
                <p className="text-sm font-bold uppercase text-slate-400">{selected.participant?.headline || "Chat"}</p>
                <h2 className="mt-1 text-2xl font-black">
                  {selected.participant?.display_name || selected.participant?.full_name || selected.participant?.email}
                </h2>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                {messages.length === 0 && <p className="text-slate-500">No messages yet.</p>}
                {messages.map((message) => (
                  <div key={message.id} className={`flex ${message.sender_user_id === user.id ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[78%] rounded-2xl px-5 py-4 ${
                        message.sender_user_id === user.id
                          ? "bg-teal-700 text-white"
                          : "border border-slate-200 bg-white text-slate-800"
                      }`}
                    >
                      <p className="whitespace-pre-wrap leading-7">{message.content}</p>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={sendMessage} className="border-t border-slate-200 p-5">
                <label>
                  <span className="label">Message</span>
                  <textarea name="content" className="field min-h-24" placeholder="Write your message..." />
                </label>
                <button className="mt-3 button-primary">Send message</button>
              </form>
            </>
          )}
        </section>
      </section>
    </div>
  );
}
