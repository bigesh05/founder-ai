"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EmptyState, PageHeader } from "@/components/VisualBits";
import { RequireUser } from "@/components/RequireUser";
import { apiRequest, type AuthUser, type InvestorRequest } from "@/lib/api";

export default function InvestorRequestsPage() {
  return (
    <RequireUser roles={["investor", "admin"]}>
      {(user) => <InvestorRequestsContent user={user} />}
    </RequireUser>
  );
}

function InvestorRequestsContent({ user }: { user: AuthUser }) {
  const router = useRouter();
  const [requests, setRequests] = useState<InvestorRequest[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const data = await apiRequest<{ requests: InvestorRequest[] }>("/investor-requests");
      setRequests(data.requests ?? []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load founder requests.");
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, []);

  async function updateRequest(formElement: HTMLFormElement, request: InvestorRequest, status: "Accepted" | "Rejected") {
    const form = new FormData(formElement);
    setNotice("");
    setError("");
    try {
      await apiRequest(`/investor-requests/${request.id}`, {
        method: "PUT",
        body: JSON.stringify({
          status,
          investor_response: String(form.get("investor_response") ?? ""),
          meeting_link: String(form.get("meeting_link") ?? ""),
        }),
      });
      setNotice(status === "Accepted" ? "Request accepted. Chat is now unlocked." : "Request rejected.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update founder request.");
    }
  }

  async function startConversation(request: InvestorRequest) {
    setNotice("");
    setError("");
    try {
      await apiRequest("/direct-chat/conversations", {
        method: "POST",
        body: JSON.stringify({ participant_user_id: request.founder_user_id }),
      });
      router.push("/chat");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start conversation.");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Founder requests"
        title="Founder conversation requests"
        description="Review founders who want to speak with you. Once you accept, the platform chat is unlocked for both sides."
      />
      {notice && <p className="mt-6 rounded-lg bg-teal-50 p-3 text-teal-800">{notice}</p>}
      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      <div className="mt-8 grid gap-4">
        {requests.length === 0 && (
          <EmptyState title="No founder requests yet" text="Founder requests to speak with you will appear here." />
        )}

        {requests.map((request) => (
          <article key={request.id} className="panel p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
              <div>
                <p className="text-sm font-bold uppercase text-slate-400">Status: {request.status || "Pending"}</p>
                <h2 className="mt-1 text-2xl font-black">
                  {request.founder?.startup_name || request.founder?.founder_name || "Founder"}
                </h2>
                <p className="mt-2 max-w-3xl leading-7 text-slate-600">
                  {request.founder?.summary || request.founder?.idea || "Founder profile details pending."}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-500">Request ID</p>
                <p className="mt-1 text-xl font-black">{request.id}</p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <Detail label="Founder message" value={request.message} />
              <Detail label="Industry" value={request.founder?.industry} />
              <Detail label="Stage" value={request.founder?.stage} />
              <Detail label="Funding need" value={request.founder?.funding_need} />
            </div>

            {request.status === "Accepted" ? (
              <div className="mt-5 rounded-lg border border-emerald-100 bg-emerald-50 p-4">
                <p className="text-sm font-black text-emerald-800">Accepted and locked</p>
                <p className="mt-2 text-sm leading-6 text-slate-700">
                  This request is accepted. Use platform chat for all further conversation.
                </p>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <Detail label="Your response" value={request.investor_response} />
                  <Detail label="Meeting / chat link" value={request.meeting_link} />
                </div>
                {user.role === "investor" && (
                  <button onClick={() => void startConversation(request)} className="mt-4 button-primary">
                    Start conversation
                  </button>
                )}
              </div>
            ) : (
              <form className="mt-5 grid gap-3 md:grid-cols-2">
                <label className="md:col-span-2">
                  <span className="label">Response</span>
                  <textarea name="investor_response" defaultValue={request.investor_response || ""} className="field min-h-24" />
                </label>
                <label>
                  <span className="label">Meeting / chat link</span>
                  <input name="meeting_link" defaultValue={request.meeting_link || ""} className="field" />
                </label>
                <div className="flex items-end gap-3">
                  <button type="button" onClick={(event) => event.currentTarget.form && void updateRequest(event.currentTarget.form, request, "Accepted")} className="button-primary">
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={(event) => event.currentTarget.form && void updateRequest(event.currentTarget.form, request, "Rejected")}
                    className="button-secondary"
                  >
                    Reject
                  </button>
                </div>
              </form>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-line text-slate-700">{value || "-"}</p>
    </div>
  );
}
