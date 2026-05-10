"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EmptyState, PageHeader } from "@/components/VisualBits";
import { RequireUser } from "@/components/RequireUser";
import { apiRequest, type AuthUser, type MentorRequest } from "@/lib/api";

export default function MentorRequestsPage() {
  return (
    <RequireUser roles={["founder", "mentor", "admin"]}>
      {(user) => <MentorRequestsContent user={user} />}
    </RequireUser>
  );
}

function MentorRequestsContent({ user }: { user: AuthUser }) {
  const router = useRouter();
  const [requests, setRequests] = useState<MentorRequest[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const data = await apiRequest<{ requests: MentorRequest[] }>("/mentor-requests");
      setRequests(data.requests ?? []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load mentor requests.");
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, []);

  async function updateRequest(formElement: HTMLFormElement, request: MentorRequest, status: "Accepted" | "Rejected") {
    const form = new FormData(formElement);
    setNotice("");
    setError("");
    try {
      await apiRequest(`/mentor-requests/${request.id}`, {
        method: "PUT",
        body: JSON.stringify({
          status,
          mentor_response: String(form.get("mentor_response") ?? ""),
          meeting_link: String(form.get("meeting_link") ?? ""),
        }),
      });
      setNotice(status === "Accepted" ? "Request accepted." : "Request rejected.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update mentor request.");
    }
  }

  async function startConversation(request: MentorRequest) {
    const participantUserId = user.role === "founder" ? request.mentor_user_id : request.founder_user_id;
    setNotice("");
    setError("");
    try {
      await apiRequest("/direct-chat/conversations", {
        method: "POST",
        body: JSON.stringify({ participant_user_id: participantUserId }),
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
        title={user.role === "founder" ? "Your mentor requests" : "Founder guidance requests"}
        description={
          user.role === "founder"
            ? "Track mentor request status. Contact details appear only after a mentor accepts."
            : "Accept or reject founder guidance requests. Once accepted, founders can see your contact details and any meeting link you share."
        }
      />
      {notice && <p className="mt-6 rounded-lg bg-teal-50 p-3 text-teal-800">{notice}</p>}
      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      <div className="mt-8 grid gap-4">
        {requests.length === 0 && (
          <EmptyState
            title="No founder requests yet"
            text={user.role === "founder" ? "Request guidance from the mentors page." : "Founder requests will appear here."}
          />
        )}

        {requests.map((request) => (
          <article key={request.id} className="panel p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
              <div>
                <p className="text-sm font-bold uppercase text-slate-400">Status: {request.status || "Pending"}</p>
                <h2 className="mt-1 text-2xl font-black">
                  {user.role === "founder"
                    ? request.mentor?.mentor_name || "Mentor"
                    : request.founder?.startup_name || request.founder?.founder_name || "Founder"}
                </h2>
                <p className="mt-2 max-w-3xl leading-7 text-slate-600">
                  {user.role === "founder"
                    ? request.mentor?.bio || "Mentor profile details pending."
                    : request.founder?.summary || request.founder?.idea || "Founder profile details pending."}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-500">Request ID</p>
                <p className="mt-1 text-xl font-black">{request.id}</p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <Detail label="Founder message" value={request.message} />
              <Detail label="Mentor response" value={request.mentor_response} />
              <Detail label="Meeting / chat link" value={request.meeting_link} />
              <Detail
                label="Unlocked contact"
                value={
                  request.status === "Accepted"
                    ? [request.mentor?.contact_email, request.mentor?.contact_note].filter(Boolean).join("\n") || "No contact details saved."
                    : "Hidden until accepted"
                }
              />
            </div>

            {request.status === "Accepted" ? (
              <div className="mt-5 rounded-lg border border-emerald-100 bg-emerald-50 p-4">
                <p className="text-sm font-black text-emerald-800">Accepted and locked</p>
                <p className="mt-2 text-sm leading-6 text-slate-700">
                  This request is accepted. Use platform chat for all further conversation.
                </p>
                {(user.role === "mentor" || user.role === "founder") && (
                  <button onClick={() => void startConversation(request)} className="mt-4 button-primary">
                    Start conversation
                  </button>
                )}
              </div>
            ) : (user.role === "mentor" || user.role === "admin") && (
              <form className="mt-5 grid gap-3 md:grid-cols-2">
                <label className="md:col-span-2">
                  <span className="label">Response</span>
                  <textarea name="mentor_response" defaultValue={request.mentor_response || ""} className="field min-h-24" />
                </label>
                <label>
                  <span className="label">Meeting / chat link</span>
                  <input name="meeting_link" defaultValue={request.meeting_link || ""} className="field" />
                </label>
                <div className="flex items-end gap-3">
                  <button type="button" onClick={(event) => event.currentTarget.form && void updateRequest(event.currentTarget.form, request, "Accepted")} className="button-primary">
                    Accept
                  </button>
                  <button type="button" onClick={(event) => event.currentTarget.form && void updateRequest(event.currentTarget.form, request, "Rejected")} className="button-secondary">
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
