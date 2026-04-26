"use client";

import { useEffect, useState } from "react";
import { RequireUser } from "@/components/RequireUser";
import { PercentBadge, ScoreMeter } from "@/components/VisualBits";
import { apiRequest, type AuthUser, type Founder, type FounderInvestorMatch } from "@/lib/api";

export default function OpportunitiesPage() {
  return (
    <RequireUser roles={["investor", "admin"]}>
      {(user) => <OpportunitiesContent user={user} />}
    </RequireUser>
  );
}

function OpportunitiesContent({ user }: { user: AuthUser }) {
  const [founders, setFounders] = useState<Founder[]>([]);
  const [matches, setMatches] = useState<FounderInvestorMatch[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const path = user.role === "investor" ? `/matches?user_id=${user.id}` : "/matches";
    apiRequest<{ matches: FounderInvestorMatch[] }>(path)
      .then((data) => setMatches(data.matches))
      .catch((err) => setError(err.message));
    apiRequest<Founder[]>("/founders").then((data) =>
      setFounders(data.sort((a, b) => (b.score_value ?? 0) - (a.score_value ?? 0))),
    );
  }, [user.id, user.role]);

  const founderRows = matches.length
    ? matches.map((match) => ({ founder: match.founder, match }))
    : founders.map((founder) => ({ founder, match: null }));

  return (
    <div>
      <span className="badge">Founder opportunities</span>
      <h1 className="mt-4 text-4xl font-black">Founder opportunities</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        Review matched founder profiles, why the match is useful and what needs human follow-up.
      </p>
      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      <div className="mt-8 space-y-6">
        {founderRows.map(({ founder, match }) => (
          <div key={founder.id} className="panel p-6">
            <div className="flex flex-col justify-between gap-6 md:flex-row">
              <div>
                <p className="text-sm font-bold uppercase text-slate-400">
                  {founder.founder_name || "Founder"} {founder.location ? `· ${founder.location}` : ""}
                </p>
                <h2 className="text-2xl font-black">{founder.startup_name || founder.idea || "Founder profile"}</h2>
                <p className="mt-2 text-slate-600">{founder.summary || founder.idea}</p>
              </div>
              <div className="grid min-w-56 grid-cols-2 gap-3">
                <PercentBadge label="Match" value={match?.match_percentage ?? 0} />
                <ScoreMeter label="Readiness" value={founder.score_value ?? 0} />
              </div>
            </div>

            <div className="mt-6 grid gap-3 md:grid-cols-4">
              <Snapshot label="Industry" value={founder.industry} />
              <Snapshot label="Stage" value={founder.stage} />
              <Snapshot label="Funding need" value={founder.funding_need} />
              <Snapshot label="Decision" value={founder.decision || "Pending"} />
            </div>

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-black text-slate-500">
                {match?.decision ?? "Match not calculated"} {match?.match_confidence ? `· ${match.match_confidence} confidence` : ""}
              </p>
              <p className="mt-2 text-slate-700">{match?.reason ?? "Add an investment plan to calculate stronger matching."}</p>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
              <section className="rounded-lg border border-slate-200 p-5">
                <h3 className="text-lg font-black">Founder profile</h3>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <Detail label="Problem" value={founder.problem} />
                  <Detail label="Solution" value={founder.solution} />
                  <Detail label="Target customer" value={founder.target_customer} />
                  <Detail label="Business model" value={founder.business_model} />
                  <Detail label="Traction" value={founder.traction} />
                  <Detail label="Revenue / users" value={founder.revenue} />
                  <Detail label="Team size" value={founder.team_size} />
                  <Detail label="Founder experience" value={founder.experience} />
                </div>
              </section>

              <section className="rounded-lg border border-slate-200 p-5">
                <h3 className="text-lg font-black">Evaluation scorecard</h3>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <ScoreMeter label="Idea" value={founder.idea_score} />
                  <ScoreMeter label="Market" value={founder.market_score} />
                  <ScoreMeter label="Team" value={founder.team_score} />
                  <ScoreMeter label="Traction" value={founder.traction_score} />
                  <ScoreMeter label="Business model" value={founder.business_model_score} />
                  <ScoreMeter label="Investor readiness" value={founder.investment_readiness_score} />
                </div>
                <div className="mt-4 grid gap-3">
                  <Detail label="Strengths" value={founder.strengths} />
                  <Detail label="Risks" value={founder.risks} />
                  <Detail label="Recommended next steps" value={founder.next_steps} />
                  <Detail label="Programme track" value={founder.programme_track} />
                </div>
              </section>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <Detail label="Investor intro angle" value={match?.intro_angle} />
              <Detail label="Investor concerns" value={match?.investor_concerns?.join("\n")} />
              <Detail label="Founder preparation" value={match?.founder_preparation?.join("\n")} />
              <Detail label="AI confidence" value={founder.evaluation_confidence || "Not recorded yet"} />
              <Detail label="Human review required" value={founder.human_review_required || "Yes"} />
              <Detail label="Escalation reason" value={founder.escalation_reason || "Human mentor review recommended before investment decision."} />
              <Detail label="Fairness note" value={founder.fairness_note || "Human review should confirm the decision is based on venture evidence, not privilege signals."} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Snapshot({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="rounded-lg bg-slate-50 p-4">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 font-black text-slate-900">{value || "-"}</p>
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
