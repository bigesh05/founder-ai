"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EmptyState, MetricCard, PageHeader } from "@/components/VisualBits";
import { RequireUser } from "@/components/RequireUser";
import { apiRequest, type AuthUser, type MentorProfile } from "@/lib/api";

export default function MentorsPage() {
  return (
    <RequireUser roles={["founder", "investor", "admin"]}>
      {(user) => <MentorsContent user={user} />}
    </RequireUser>
  );
}

function MentorsContent({ user }: { user: AuthUser }) {
  const router = useRouter();
  const [mentors, setMentors] = useState<MentorProfile[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);
  const [messageByMentor, setMessageByMentor] = useState<Record<number, string>>({});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const isAdmin = user.role === "admin";

  async function load() {
    try {
      const data = await apiRequest<MentorProfile[]>("/mentors");
      setMentors(data ?? []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load mentors.");
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, []);

  async function requestMentor(event: FormEvent<HTMLFormElement>, mentor: MentorProfile) {
    event.preventDefault();
    setNotice("");
    setError("");
    try {
      await apiRequest("/mentor-requests", {
        method: "POST",
        body: JSON.stringify({
          mentor_user_id: mentor.user_id,
          message: messageByMentor[mentor.user_id] || "",
        }),
      });
      setNotice("Mentor request sent.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send mentor request.");
    }
  }

  async function startConversation(mentor: MentorProfile) {
    setNotice("");
    setError("");
    try {
      await apiRequest("/direct-chat/conversations", {
        method: "POST",
        body: JSON.stringify({ participant_user_id: mentor.user_id }),
      });
      router.push("/chat");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start conversation.");
    }
  }

  const requested = mentors.filter((mentor) => mentor.request).length;
  const accepted = mentors.filter((mentor) => mentor.request?.status === "Accepted").length;

  return (
    <div>
      <PageHeader
        eyebrow={isAdmin ? "Mentor records" : "Mentors"}
        title={isAdmin ? "Mentor records" : "Human mentors for founder guidance"}
        description={
          isAdmin
            ? "Review all registered mentors, their expertise and profile completeness."
            : user.role === "investor"
              ? "Browse the human expert layer supporting founders before and after investor-readiness work."
            : "Browse expert mentors, review their focus areas and request guidance. Contact details unlock only after a mentor accepts."
        }
      />
      {notice && <p className="mt-6 rounded-lg bg-teal-50 p-3 text-teal-800">{notice}</p>}
      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      <section className="mt-8 grid gap-4 md:grid-cols-3">
        <MetricCard label="Mentors listed" value={mentors.length} accent />
        <MetricCard label={isAdmin ? "With expertise" : "Requested"} value={isAdmin ? mentors.filter((mentor) => mentor.expertise).length : requested} />
        <MetricCard label={isAdmin ? "With contact" : "Accepted"} value={isAdmin ? mentors.filter((mentor) => mentor.contact_visible).length : accepted} accent />
      </section>

      <div className={`mt-8 grid gap-4 ${isAdmin ? "" : "md:grid-cols-2"}`}>
        {mentors.length === 0 && (
          <EmptyState
            title="No mentors listed yet"
            text="Mentor profiles will appear after mentors complete their profile."
          />
        )}

        {mentors.map((mentor, index) => {
          const isOpen = openId === mentor.id;
          return (
            <article key={mentor.id} className="panel overflow-hidden">
              <div className="p-6">
                <div className="flex flex-col justify-between gap-5 lg:flex-row">
                  <div>
                    {isAdmin && <p className="text-sm font-bold uppercase text-slate-400">Record {index + 1}</p>}
                    <p className="text-sm font-bold uppercase text-slate-400">{mentor.role_title || "Mentor"}</p>
                    <h2 className="mt-1 text-2xl font-black">{mentor.mentor_name || "Mentor profile"}</h2>
                    <p className="mt-2 max-w-3xl leading-7 text-slate-600">{mentor.bio || "No bio saved yet."}</p>
                    <div className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
                      <Tag>{mentor.company || "Independent"}</Tag>
                      <Tag>{mentor.location || "Location pending"}</Tag>
                      <Tag>{mentor.sectors || "Sector open"}</Tag>
                      <Tag>{mentor.stages || "Stage open"}</Tag>
                    </div>
                  </div>
                  <div className="min-w-48 rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm font-bold text-slate-500">Request status</p>
                    <p className="mt-1 text-2xl font-black">{mentor.request?.status || (isAdmin ? "Listed" : "Not requested")}</p>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  <Detail label="Expertise" value={mentor.expertise} />
                  <Detail label="Availability" value={mentor.availability} />
                  <Detail label="Session style" value={mentor.session_style} />
                  <Detail label="Investor network support" value={mentor.investor_network} />
                </div>

                {mentor.contact_visible && (
                  <div className="mt-5 rounded-lg border border-emerald-100 bg-emerald-50 p-4">
                    <p className="text-sm font-black text-emerald-800">Contact unlocked</p>
                    <p className="mt-2 text-sm leading-6 text-slate-700">{mentor.contact_email || "No contact email saved."}</p>
                    <p className="mt-1 text-sm leading-6 text-slate-700">{mentor.contact_note || ""}</p>
                  </div>
                )}

                {user.role === "founder" && mentor.request?.status === "Accepted" && (
                  <button onClick={() => void startConversation(mentor)} className="mt-5 button-primary">
                    Start conversation
                  </button>
                )}

                {user.role === "founder" && mentor.request?.status !== "Accepted" && (
                  <form onSubmit={(event) => void requestMentor(event, mentor)} className="mt-5">
                    <label>
                      <span className="label">Request message</span>
                      <textarea
                        value={messageByMentor[mentor.user_id] ?? ""}
                        onChange={(event) => setMessageByMentor((current) => ({ ...current, [mentor.user_id]: event.target.value }))}
                        className="field min-h-24"
                        placeholder="Explain what guidance you need..."
                      />
                    </label>
                    <button className="mt-3 button-primary" disabled={mentor.request?.status === "Pending" || mentor.request?.status === "Accepted"}>
                      {mentor.request?.status === "Accepted"
                        ? "Accepted"
                        : mentor.request?.status === "Pending"
                          ? "Request pending"
                          : mentor.request?.status === "Rejected"
                            ? "Request again"
                            : "Request guidance"}
                    </button>
                  </form>
                )}

                {isAdmin && (
                  <button onClick={() => setOpenId(isOpen ? null : mentor.id)} className="mt-5 button-secondary">
                    {isOpen ? "Hide all data" : "View all data"}
                  </button>
                )}
              </div>
              {isAdmin && isOpen && <MentorFullRecord mentor={mentor} />}
            </article>
          );
        })}
      </div>
    </div>
  );
}

function MentorFullRecord({ mentor }: { mentor: MentorProfile }) {
  return (
    <div className="border-t border-slate-200 bg-slate-50 p-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h3 className="text-xl font-black">Mentor database record</h3>
        <div className="mt-4 grid gap-3">
          <Detail label="Database ID" value={String(mentor.id)} />
          <Detail label="User ID" value={String(mentor.user_id)} />
          <Detail label="Name" value={mentor.mentor_name} />
          <Detail label="Role / title" value={mentor.role_title} />
          <Detail label="Company" value={mentor.company} />
          <Detail label="Location" value={mentor.location} />
          <Detail label="Bio" value={mentor.bio} />
          <Detail label="Expertise" value={mentor.expertise} />
          <Detail label="Sectors" value={mentor.sectors} />
          <Detail label="Stages" value={mentor.stages} />
          <Detail label="Experience" value={mentor.experience_years} />
          <Detail label="Availability" value={mentor.availability} />
          <Detail label="Session style" value={mentor.session_style} />
          <Detail label="Investor network" value={mentor.investor_network} />
          <Detail label="Website" value={mentor.website} />
          <Detail label="LinkedIn" value={mentor.linkedin} />
          <Detail label="Contact email" value={mentor.contact_email} />
          <Detail label="Contact note" value={mentor.contact_note} />
        </div>
      </section>
    </div>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{children}</span>;
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-line text-slate-700">{value || "-"}</p>
    </div>
  );
}
