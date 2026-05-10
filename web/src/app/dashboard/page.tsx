"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState, MetricCard, PageHeader, ScoreMeter } from "@/components/VisualBits";
import { RequireUser } from "@/components/RequireUser";
import {
  apiRequest,
  type AuthUser,
  type Founder,
  type FounderInvestorMatch,
  type Investor,
  type MentorRequest,
  type ProgressUpdate,
} from "@/lib/api";

type FounderProfileResponse = { profile: Founder | null };

export default function DashboardPage() {
  return (
    <RequireUser>
      {(user) => <DashboardContent user={user} />}
    </RequireUser>
  );
}

function DashboardContent({ user }: { user: AuthUser }) {
  if (user.role === "founder") return <FounderCommandCenter user={user} />;
  if (user.role === "admin") return <AdminFounderRecords />;
  if (user.role === "mentor") return <MentorCommandCenter user={user} />;
  return <InvestorCommandCenter user={user} />;
}

function FounderCommandCenter({ user }: { user: AuthUser }) {
  const [profile, setProfile] = useState<Founder | null>(null);
  const [matches, setMatches] = useState<FounderInvestorMatch[]>([]);
  const [updates, setUpdates] = useState<ProgressUpdate[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<FounderProfileResponse>(`/users/${user.id}/founder-profile`)
      .then((data) => setProfile(data.profile))
      .catch((err) => setError(err.message));
    apiRequest<{ matches: FounderInvestorMatch[] }>("/matches")
      .then((data) => setMatches((data.matches ?? []).filter((match) => match.founder.user_id === user.id).slice(0, 3)))
      .catch(() => setMatches([]));
    apiRequest<{ updates: ProgressUpdate[] }>(`/users/${user.id}/progress-updates`)
      .then((data) => setUpdates((data.updates ?? []).slice(0, 3)))
      .catch(() => setUpdates([]));
  }, [user.id]);

  const completion = profile ? profileCompletion(profile) : 0;
  const bestMatch = matches[0]?.match_percentage ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="Founder command center"
        title={`Welcome${user.full_name ? `, ${user.full_name.split(" ")[0]}` : ""}.`}
        description="A focused view of readiness, investor fit and the next actions that move the company closer to funding."
        action={<Link className="button-primary" href="/profile">{profile ? "Review profile" : "Complete profile"}</Link>}
      />

      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      {!profile ? (
        <div className="mt-8">
          <EmptyState
            title="Create your founder dossier"
            text="Your profile powers evaluation, investor matching and more useful AI guidance. Start there before anything else."
            action={<Link className="button-primary" href="/profile">Create profile</Link>}
          />
        </div>
      ) : (
        <>
          <section className="mt-8 grid gap-4 md:grid-cols-4">
            <MetricCard label="Profile completion" value={`${completion}%`} accent />
            <MetricCard label="Readiness score" value={`${scoreValue(profile)}/10`} />
            <MetricCard label="Best investor match" value={`${bestMatch}%`} accent />
            <MetricCard label="Progress updates" value={updates.length} />
          </section>

          <section className="mt-8 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <FounderSummaryCard founder={profile} />
            <div className="panel p-6">
              <p className="text-sm font-bold uppercase text-slate-400">Recommended next actions</p>
              <h2 className="mt-2 text-2xl font-black">What to improve next</h2>
              <ActionList value={profile.next_steps || profile.investor_readiness_checklist || profile.thirty_day_plan} />
              <Link className="mt-6 inline-flex button-secondary" href="/mentor">
                Ask Alex AI
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function InvestorCommandCenter({ user }: { user: AuthUser }) {
  const [founders, setFounders] = useState<Founder[]>([]);
  const [matches, setMatches] = useState<FounderInvestorMatch[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<Founder[]>("/founders")
      .then((data) => setFounders((data ?? []).sort((a, b) => scoreValue(b) - scoreValue(a))))
      .catch((err) => setError(err.message));
    apiRequest<{ matches: FounderInvestorMatch[] }>(`/matches?user_id=${user.id}`)
      .then((data) => setMatches(data.matches ?? []))
      .catch(() => setMatches([]));
  }, [user.id]);

  const evaluated = founders.filter((founder) => founder.score || founder.summary).length;
  const avg = founders.length
    ? (founders.reduce((sum, founder) => sum + scoreValue(founder), 0) / founders.length).toFixed(1)
    : "0";
  const best = matches[0]?.match_percentage ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="Investor command center"
        title="Deal flow, ranked by fit."
        description="Review founder opportunities with enough context to decide who deserves attention."
        action={<Link className="button-primary" href="/opportunities">View opportunities</Link>}
      />

      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      <section className="mt-8 grid gap-4 md:grid-cols-4">
        <MetricCard label="Founder profiles" value={founders.length} accent />
        <MetricCard label="Evaluated" value={evaluated} />
        <MetricCard label="Average readiness" value={`${avg}/10`} accent />
        <MetricCard label="Best match" value={`${best}%`} />
      </section>

      <section className="mt-8 grid gap-5">
        {founders.length === 0 && (
          <EmptyState
            title="No founder records yet"
            text="Founder profiles will appear here once users create their startup dossiers."
          />
        )}
        {founders.slice(0, 5).map((founder, index) => (
          <FounderListCard key={founder.id} founder={founder} label={`Priority ${index + 1}`} />
        ))}
      </section>
    </div>
  );
}

function MentorCommandCenter({ user }: { user: AuthUser }) {
  const [founders, setFounders] = useState<Founder[]>([]);
  const [investors, setInvestors] = useState<Investor[]>([]);
  const [requests, setRequests] = useState<MentorRequest[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<Founder[]>("/founders")
      .then((data) => setFounders(data ?? []))
      .catch((err) => setError(err.message));
    apiRequest<Investor[]>("/investors")
      .then((data) => setInvestors(data ?? []))
      .catch(() => setInvestors([]));
    apiRequest<{ requests: MentorRequest[] }>("/mentor-requests")
      .then((data) => setRequests(data.requests ?? []))
      .catch(() => setRequests([]));
  }, []);

  const pending = requests.filter((request) => request.status === "Pending").length;
  const accepted = requests.filter((request) => request.status === "Accepted").length;

  return (
    <div>
      <PageHeader
        eyebrow="Mentor command center"
        title={`Guide founders with the right human layer${user.full_name ? `, ${user.full_name.split(" ")[0]}` : ""}.`}
        description="Review founder profiles, understand investor coverage and manage guidance requests from one mentor workspace."
        action={<Link className="button-primary" href="/mentor-requests">View founder requests</Link>}
      />
      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      <section className="mt-8 grid gap-4 md:grid-cols-4">
        <MetricCard label="Founder profiles" value={founders.length} accent />
        <MetricCard label="Investors visible" value={investors.length} />
        <MetricCard label="Pending requests" value={pending} accent />
        <MetricCard label="Accepted founders" value={accepted} />
      </section>
      <section className="mt-8 grid gap-6 xl:grid-cols-[1fr_1fr]">
        <div className="panel p-6">
          <p className="text-sm font-bold uppercase text-slate-400">Founder support</p>
          <h2 className="mt-2 text-2xl font-black">Find founders to guide</h2>
          <p className="mt-2 leading-7 text-slate-600">
            Review founder profiles, spot gaps and help them prepare for the right investor conversations.
          </p>
          <Link className="mt-5 inline-flex button-secondary" href="/founder-directory">Open founder directory</Link>
        </div>
        <div className="panel p-6">
          <p className="text-sm font-bold uppercase text-slate-400">Investor bridge</p>
          <h2 className="mt-2 text-2xl font-black">Understand investor fit</h2>
          <p className="mt-2 leading-7 text-slate-600">
            Browse investor profiles and use your judgement to suggest the most relevant outreach paths for founders.
          </p>
          <Link className="mt-5 inline-flex button-secondary" href="/investors">Open investor directory</Link>
        </div>
      </section>
    </div>
  );
}

function AdminFounderRecords() {
  const [founders, setFounders] = useState<Founder[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<Founder[]>("/founders")
      .then((data) => setFounders((data ?? []).sort((a, b) => scoreValue(b) - scoreValue(a))))
      .catch((err) => setError(err.message));
  }, []);

  const evaluated = founders.filter((founder) => founder.score || founder.summary).length;
  const reviewNeeded = founders.filter((founder) => founder.human_review_required !== "No").length;
  const avg = founders.length
    ? (founders.reduce((sum, founder) => sum + scoreValue(founder), 0) / founders.length).toFixed(1)
    : "0";

  return (
    <div>
      <PageHeader
        eyebrow="Founder records"
        title="Founder and company records"
        description="All founder, company, profile and evaluation details live here. Use the matching board only for founder-investor fit."
      />

      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      <section className="mt-8 grid gap-4 md:grid-cols-4">
        <MetricCard label="Founder profiles" value={founders.length} accent />
        <MetricCard label="Evaluated" value={evaluated} />
        <MetricCard label="Average readiness" value={`${avg}/10`} accent />
        <MetricCard label="Human review needed" value={reviewNeeded} />
      </section>

      <section className="mt-8 grid gap-5">
        {founders.length === 0 && (
          <EmptyState
            title="No founder records yet"
            text="Founder records will appear after founders complete their startup profile."
          />
        )}
        {founders.map((founder, index) => {
          const isOpen = openId === founder.id;
          return (
            <div key={founder.id} className="panel overflow-hidden">
              <div className="p-6">
                <div className="flex flex-col justify-between gap-5 lg:flex-row">
                  <div>
                    <p className="text-sm font-bold uppercase text-slate-400">Record {index + 1}</p>
                    <h2 className="mt-1 text-2xl font-black">{founder.startup_name || founder.idea || "Founder profile"}</h2>
                    <p className="mt-2 max-w-3xl leading-7 text-slate-600">{founder.summary || founder.idea || "No summary saved yet."}</p>
                    <div className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
                      <Tag>{founder.founder_name || "Founder pending"}</Tag>
                      <Tag>{founder.industry || "Industry pending"}</Tag>
                      <Tag>{founder.stage || "Stage pending"}</Tag>
                      <Tag>{founder.funding_need || "Funding pending"}</Tag>
                    </div>
                  </div>
                  <div className="grid min-w-80 gap-3 sm:grid-cols-2">
                    <ScoreMeter label="Readiness" value={scoreValue(founder)} />
                    <ScoreMeter label="Traction" value={founder.traction_score ?? 0} />
                  </div>
                </div>
                <button
                  onClick={() => setOpenId(isOpen ? null : founder.id)}
                  className="mt-5 button-secondary"
                >
                  {isOpen ? "Hide all data" : "View all data"}
                </button>
              </div>
              {isOpen && <FounderFullRecord founder={founder} />}
            </div>
          );
        })}
      </section>
    </div>
  );
}

function FounderSummaryCard({ founder }: { founder: Founder }) {
  return (
    <div className="panel p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <p className="text-sm font-bold uppercase text-slate-400">{founder.founder_name || "Founder"}</p>
          <h2 className="mt-1 text-3xl font-black">{founder.startup_name || "Startup profile"}</h2>
          <p className="mt-3 max-w-3xl leading-7 text-slate-600">
            {founder.summary || founder.idea || "Add a sharper idea summary so investors and mentors can understand the opportunity quickly."}
          </p>
        </div>
        <StatusPill value={founder.evaluation_decision || founder.decision || "Not evaluated yet"} />
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <Snapshot label="Stage" value={founder.stage} />
        <Snapshot label="Industry" value={founder.industry} />
        <Snapshot label="Funding need" value={founder.funding_need} />
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <ScoreMeter label="Market" value={founder.market_score ?? 0} />
        <ScoreMeter label="Traction" value={founder.traction_score ?? 0} />
        <ScoreMeter label="Investor readiness" value={founder.investment_readiness_score ?? 0} />
      </div>
    </div>
  );
}

function FounderListCard({ founder, label }: { founder: Founder; label: string }) {
  return (
    <div className="panel p-6">
      <div className="flex flex-col justify-between gap-5 lg:flex-row">
        <div>
          <p className="text-sm font-bold uppercase text-slate-400">{label}</p>
          <h2 className="mt-1 text-2xl font-black">{founder.startup_name || founder.idea || "Founder profile"}</h2>
          <p className="mt-2 max-w-3xl leading-7 text-slate-600">{founder.summary || founder.idea || "No summary saved yet."}</p>
        </div>
        <div className="grid min-w-80 gap-3 sm:grid-cols-2">
          <ScoreMeter label="Readiness" value={scoreValue(founder)} />
          <ScoreMeter label="Traction" value={founder.traction_score ?? 0} />
        </div>
      </div>
    </div>
  );
}

function FounderFullRecord({ founder }: { founder: Founder }) {
  return (
    <div className="border-t border-slate-200 bg-slate-50 p-6">
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="text-xl font-black">Company profile</h3>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <Detail label="Founder name" value={founder.founder_name} />
            <Detail label="Startup name" value={founder.startup_name} />
            <Detail label="Location" value={founder.location} />
            <Detail label="Website" value={founder.website} />
            <Detail label="Pitch deck" value={founder.pitch_deck_url} />
            <Detail label="Team size" value={founder.team_size} />
            <Detail label="Revenue / users" value={founder.revenue} />
            <Detail label="Funding need" value={founder.funding_need} />
          </div>
          <div className="mt-4 grid gap-3">
            <Detail label="Startup idea" value={founder.idea} />
            <Detail label="Problem" value={founder.problem} />
            <Detail label="Solution" value={founder.solution} />
            <Detail label="Target customer" value={founder.target_customer} />
            <Detail label="Business model" value={founder.business_model} />
            <Detail label="Traction" value={founder.traction} />
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="text-xl font-black">Evaluation record</h3>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <ScoreMeter label="Overall" value={scoreValue(founder)} />
            <ScoreMeter label="Idea" value={founder.idea_score ?? 0} />
            <ScoreMeter label="Market" value={founder.market_score ?? 0} />
            <ScoreMeter label="Team" value={founder.team_score ?? 0} />
            <ScoreMeter label="Traction" value={founder.traction_score ?? 0} />
            <ScoreMeter label="Investor readiness" value={founder.investment_readiness_score ?? 0} />
          </div>
          <div className="mt-4 grid gap-3">
            <Detail label="Decision" value={founder.evaluation_decision || founder.decision || "Not evaluated yet"} />
            <Detail label="Strengths" value={founder.strengths} />
            <Detail label="Risks" value={founder.risks} />
            <Detail label="Next steps" value={founder.next_steps} />
            <Detail label="Programme track" value={founder.programme_track} />
            <Detail label="Fairness note" value={founder.fairness_note} />
          </div>
        </section>
      </div>
    </div>
  );
}

function Snapshot({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 font-black text-slate-950">{value || "-"}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-line text-slate-700">{value || "-"}</p>
    </div>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">{children}</span>;
}

function StatusPill({ value }: { value: string }) {
  return (
    <span className="rounded-full bg-slate-950 px-3 py-1 text-sm font-black text-white">
      {value}
    </span>
  );
}

function ActionList({ value }: { value?: string | null }) {
  const items = (value || "Clarify traction evidence\nPrepare investor-ready funding ask\nUpdate progress after the next milestone")
    .split(/\n|;|\./)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 4);

  return (
    <div className="mt-5 space-y-3">
      {items.map((item, index) => (
        <div key={item} className="flex gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-black text-white">
            {index + 1}
          </span>
          <p className="leading-7 text-slate-700">{item}</p>
        </div>
      ))}
    </div>
  );
}

function profileCompletion(profile: Founder) {
  const keys: Array<keyof Founder> = [
    "founder_name",
    "startup_name",
    "industry",
    "stage",
    "idea",
    "problem",
    "solution",
    "target_customer",
    "business_model",
    "traction",
    "funding_need",
  ];
  const complete = keys.filter((key) => Boolean(profile[key])).length;
  return Math.round((complete / keys.length) * 100);
}

function scoreValue(founder: Founder | null) {
  if (!founder) return 0;
  return founder.score_value ?? founder.evaluation_score ?? 0;
}
